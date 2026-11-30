"""Compute the shared SC Trade ladder estimates with Broken Oath Builder's live simulator."""

import concurrent.futures
import json
import os
import pathlib
import sys
from urllib.error import HTTPError

from playwright.sync_api import sync_playwright

from ladder_index import read

SIMULATE = """heroes => heroes.map(hero => {
  const ch = window.BOLadderChar(hero), gd = window.GD, rl = hero.rupture_level;
  const deep = gd.deep || {}, levels = deep.LadderMonsterLevels || [], max = deep.MapMaxLevel || 80;
  const enemyLevel = rl > 0 ? (rl <= max || !levels.length ? rl : levels[Math.min(rl-max, levels.length)-1]) : undefined;
  const curses = Object.fromEntries(ch.hotbar.filter(id => gd.curses[id]).map(id => [id, {on:true,dread:0}]));
  const damage = hero.build.skill_damage || {};
  const skills = Object.keys(damage).filter(id => id !== 'hidden' && damage[id]>0).sort((a,b)=>damage[b]-damage[a]);
  if(hero.main_skill && hero.main_skill!=='hidden' && !skills.includes(hero.main_skill))skills.push(hero.main_skill);
  for(const id of skills){
    ch.mainSkill=id;
    try {
      const r=window.BOSim.calcSkill(gd,ch,id,{enemyRarity:'boss',enemyLevel,ruptureLevel:rl||undefined,curses});
      if(r && !r.error && !r.unsupported && Number.isFinite(r.totalDps) && r.totalDps>0)
        return [hero.hero,Math.round(r.totalDps),id];
    } catch { continue; }
  }
  return [hero.hero,null,null];
})"""


def simulate(folder):
    path = pathlib.Path(folder) / "ladder.json"
    ladder = json.loads(path.read_text())
    heroes = [h for h in ladder["heroes"] if h.get("has_build")]

    def profile(hero):
        try:
            data = read(hero["build"])
        except HTTPError as error:
            if error.code == 404:
                return None
            raise
        return dict(hero, build=data["build"])

    estimates = {}
    with sync_playwright() as pw, concurrent.futures.ThreadPoolExecutor(10) as pool:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("LADDER_CHROMIUM") or None
        )
        page = browser.new_page()
        page.goto("https://builder.lilshrimper.dev/", wait_until="domcontentloaded")
        page.wait_for_function(
            "() => !!(window.GD?.deep && window.BOSim?.calcSkill && window.BOLadderChar)",
            timeout=60000,
        )
        profiles = pool.map(profile, heroes)
        batch = []
        for hero in profiles:
            if hero:
                batch.append(hero)
            if len(batch) == 20:
                for uid, value, skill in page.evaluate(SIMULATE, batch):
                    estimates[uid] = (value, skill)
                batch.clear()
        if batch:
            for uid, value, skill in page.evaluate(SIMULATE, batch):
                estimates[uid] = (value, skill)
    if not any(value for value, skill in estimates.values()):
        raise RuntimeError("Builder returned no valid DPS estimates")
    for hero in ladder["heroes"]:
        hero["sim_dps"], hero["sim_skill"] = estimates.get(hero["hero"], (None, None))
    path.write_text(json.dumps(ladder, separators=(",", ":")))
    print(
        f"Sim DPS available for {sum(v is not None for v, s in estimates.values())}/{len(heroes)} heroes"
    )


if __name__ == "__main__":
    simulate(sys.argv[1])
