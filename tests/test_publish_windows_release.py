"""Regression cases for the GitHub-only Windows release gate."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from publish_windows_release import (
    exact_run,
    release_candidate,
    uploaded_assets,
    version_tuple,
)

SHA = "a" * 40
BRANCH = "release/v1.4.237"
PR = {
    "state": "MERGED",
    "baseRefName": "main",
    "headRefName": BRANCH,
    "isCrossRepository": False,
    "title": "Release oath.tools 1.4.237",
    "headRefOid": SHA,
}
RUN = {
    "headSha": SHA,
    "headBranch": BRANCH,
    "event": "push",
    "status": "completed",
    "conclusion": "success",
    "databaseId": 10,
}


class ReleaseGateTest(unittest.TestCase):
    def test_strict_stable_release_order(self):
        self.assertGreater(version_tuple("1.4.237"), version_tuple("1.4.236"))
        self.assertGreater(version_tuple("1.4.10"), version_tuple("1.4.9"))
        for candidate in ("v1.4.237", "1.4.237-beta", "1.4.0237", "../1.4.237"):
            with self.assertRaises(ValueError):
                version_tuple(candidate)

    def test_only_exact_merged_repository_release_pr(self):
        self.assertEqual(release_candidate([PR], "1.4.237"), SHA)
        for override in (
            {"isCrossRepository": True},
            {"state": "OPEN"},
            {"baseRefName": "feature"},
            {"headRefName": "release/v1.4.236"},
            {"title": "A test build"},
            {"headRefOid": "main"},
        ):
            with self.assertRaises(ValueError):
                release_candidate([PR | override], "1.4.237")
        with self.assertRaises(ValueError):
            release_candidate([PR, PR], "1.4.237")

    def test_later_failed_or_pending_run_does_not_fall_back_to_green(self):
        self.assertEqual(exact_run([RUN], SHA, BRANCH, "push"), 10)
        for override in ({"conclusion": "failure"}, {"status": "queued"}):
            with self.assertRaises(ValueError):
                exact_run([RUN | override, RUN], SHA, BRANCH, "push")
        with self.assertRaises(ValueError):
            exact_run([RUN | {"headSha": "b" * 40}], SHA, BRANCH, "push")
        with self.assertRaises(ValueError):
            exact_run([RUN], SHA, BRANCH, "pull_request")

    def test_draft_must_match_exact_hashes_and_commit(self):
        asset = {"name": "latest.yml", "digest": "sha256:abc"}
        draft = {"isDraft": True, "targetCommitish": SHA, "assets": [asset]}
        uploaded_assets(draft, {"latest.yml": "sha256:abc"}, SHA)
        for override in (
            {"isDraft": False},
            {"targetCommitish": "main"},
            {"assets": [asset, asset]},
            {"assets": [asset | {"digest": "sha256:xyz"}]},
        ):
            with self.assertRaises(ValueError):
                uploaded_assets(draft | override, {"latest.yml": "sha256:abc"}, SHA)


if __name__ == "__main__":
    unittest.main()
