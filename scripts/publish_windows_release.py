"""Publish only the verified Windows package from a merged release PR."""

import argparse
import hashlib
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

from check_windows_release import (
    BLOCKMAP,
    INSTALLER,
    LATEST,
    PORTABLE,
    SUMS,
    verify_release,
)

REPO = "KhassGit/oath.tools"
ASSETS = {BLOCKMAP, INSTALLER, LATEST, PORTABLE, SUMS}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def version_tuple(version):
    require(
        isinstance(version, str)
        and re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", version),
        "Expected a stable version such as 1.4.237",
    )
    return tuple(map(int, version.split(".")))


def exact_run(runs, candidate, branch, event):
    matches = [
        row
        for row in runs
        if row.get("headSha") == candidate
        and row.get("headBranch") == branch
        and row.get("event") == event
    ]
    require(
        matches
        and matches[0].get("status") == "completed"
        and matches[0].get("conclusion") == "success"
        and type(matches[0].get("databaseId")) is int,
        f"Newest exact {event} run is absent or not green",
    )
    return matches[0]["databaseId"]


def release_candidate(prs, version):
    branch = f"release/v{version}"
    candidates = [
        row
        for row in prs
        if row.get("state") == "MERGED"
        and row.get("baseRefName") == "main"
        and row.get("headRefName") == branch
        and row.get("isCrossRepository") is False
        and row.get("title") == f"Release oath.tools {version}"
    ]
    require(len(candidates) == 1, "Expected exactly one merged release PR")
    sha = candidates[0].get("headRefOid")
    require(
        isinstance(sha, str) and re.fullmatch(r"[a-f0-9]{40}", sha),
        "Invalid release commit",
    )
    return sha


def digests(out):
    require(
        {path.name for path in out.iterdir()} == ASSETS, "Unexpected artifact files"
    )
    require(
        all(
            (out / name).is_file() and not (out / name).is_symlink() for name in ASSETS
        ),
        "Invalid artifact file",
    )
    result = {}
    for name in ASSETS:
        with (out / name).open("rb") as stream:
            result[name] = "sha256:" + hashlib.file_digest(stream, "sha256").hexdigest()
    return result


def uploaded_assets(draft, hashes, candidate):
    require(
        draft.get("isDraft") is True and draft.get("targetCommitish") == candidate,
        "Unexpected release draft",
    )
    actual = draft.get("assets", [])
    require(
        len(actual) == len(hashes)
        and {asset.get("name"): asset.get("digest") for asset in actual} == hashes,
        "Release draft files did not match the verified artifact",
    )


def gh(*args, parse=True):
    output = subprocess.check_output(["gh", *args, "--repo", REPO], text=True)
    return json.loads(output) if parse else output.strip()


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def latest():
    current = gh("release", "view", "--json", "tagName")["tagName"]
    require(current.startswith("v"), "Unexpected Latest release format")
    version_tuple(current[1:])
    return current


def run(publish):
    git("fetch", "--no-tags", "origin", "main")
    main = git("rev-parse", "origin/main")
    version = json.loads(git("show", f"{main}:desktop/package.json"))["version"]
    expected = version_tuple(version)
    tag = f"v{version}"
    before = latest()
    require(expected >= version_tuple(before[1:]), "Refusing an older version")
    if publish:
        require(
            os.environ.get("GITHUB_ACTIONS") == "true"
            and os.environ.get("GITHUB_REF") == "refs/heads/main",
            "Publication is only allowed in Actions on main",
        )
    if publish and before == tag:
        print(f"{tag} is already Latest; nothing to change")
        return
    branch = f"release/{tag}"
    prs = gh(
        "pr",
        "list",
        "--state",
        "merged",
        "--base",
        "main",
        "--head",
        branch,
        "--json",
        "state,baseRefName,headRefName,isCrossRepository,title,headRefOid",
    )
    candidate = release_candidate(prs, version)
    git("merge-base", "--is-ancestor", candidate, main)
    require(
        json.loads(git("show", f"{candidate}:desktop/package.json"))["version"]
        == version,
        "Release source version mismatch",
    )
    notes = git("show", f"{candidate}:docs/release-notes-{tag}.md")
    require(notes.startswith(f"# oath.tools {version}\n"), "Unexpected release notes")
    fields = "databaseId,headSha,headBranch,event,status,conclusion"

    def verified_run(workflow, event):
        return exact_run(
            gh(
                "run",
                "list",
                "--workflow",
                workflow,
                "--branch",
                branch,
                "--commit",
                candidate,
                "--event",
                event,
                "--json",
                fields,
            ),
            candidate,
            branch,
            event,
        )

    package_run = verified_run("windows-package.yml", "push")
    verified_run("contributor-checks.yml", "pull_request")

    with tempfile.TemporaryDirectory(prefix="oath-release-") as work:
        staging = Path(work)
        artifact = staging / "qa"
        gh(
            "run",
            "download",
            str(package_run),
            "--name",
            "oath-tools-windows-qa",
            "--dir",
            str(artifact),
            parse=False,
        )
        hashes = digests(artifact)
        blocks = verify_release(artifact, version)
        print(
            f"Verified {tag} from Windows run {package_run}: five assets and {blocks} installer blocks"
        )
        if not publish:
            print("Dry run: no release was created")
            return
        require(latest() == before, "Latest changed during verification")
        git("fetch", "--no-tags", "origin", "main")
        require(
            json.loads(git("show", "origin/main:desktop/package.json"))["version"]
            == version,
            "Main moved to a different release version",
        )
        require(
            not git("ls-remote", "--tags", "origin", f"refs/tags/{tag}"),
            "Tag already exists; inspect it before publishing",
        )
        notes_path = staging / "notes.md"
        notes_path.write_text(notes + "\n", encoding="utf-8")
        gh(
            "release",
            "create",
            tag,
            *(str(artifact / name) for name in sorted(ASSETS)),
            "--target",
            candidate,
            "--draft",
            "--title",
            f"oath.tools {version}",
            "--notes-file",
            str(notes_path),
            parse=False,
        )
        uploaded_assets(
            gh("release", "view", tag, "--json", "assets,isDraft,targetCommitish"),
            hashes,
            candidate,
        )
        require(latest() == before, "Latest changed during upload; inspect the draft")
        gh("release", "edit", tag, "--draft=false", "--latest", parse=False)
        require(latest() == tag, "Release did not become Latest")
        require(
            git("ls-remote", "--tags", "origin", f"refs/tags/{tag}").split()[0]
            == candidate,
            "Public tag does not match the reviewed candidate",
        )

        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as stream:
            stream.write(f"released_tag={tag}\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--publish", action="store_true", help="publish instead of validating"
    )
    run(parser.parse_args().publish)
