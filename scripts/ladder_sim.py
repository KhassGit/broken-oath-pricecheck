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
  const stats = {};
  const add = (group, label, value) => {
    if (Number.isFinite(value)) (stats[group] ??= {})[label] = Math.round(value * 100) / 100;
  };
  let ehp = null;
  if (ch.items.length && window.ladderDefence) {
    const d = window.ladderDefence(ch), H = gd.scaling.Hero || {};
    const resist = (d.resParts || []).map(([,v]) => Math.min(H.ResistCap || 75,v));
    if (resist.length) {
      // Same average-resistance and avoidance model as Builder's ladder.
      const avg = resist.reduce((a,b)=>a+b,0)/resist.length;
      const eff = d.evasion*(H.EvasionScale||0)/(1+(enemyLevel||ch.level||1)*(H.EvasionMlvlFactor||0));
      const evade = H.EvasionBase && eff>0 ? Math.min((H.EvasionMax||75)/100,1-H.EvasionBase/(H.EvasionBase+eff)) : 0;
      ehp = Math.round((d.life+d.es)/Math.max(.02,Math.max(.05,1-avg/100)*(1-.5*evade)));
    }
    for (const [label,value] of Object.entries({Life:d.life,'Energy shield':d.es,Armour:d.armour,Evasion:d.evasion,...d.attr})) add('Defence',label,value);
    for (const [type,value] of d.resParts || []) add('Defence',type+' resistance (%)',Math.min(H.ResistCap||75,value));
  }
  const curses = Object.fromEntries(ch.hotbar.filter(id => gd.curses[id]).map(id => [id, {on:true,dread:0}]));
  const damage = hero.build.skill_damage || {};
  const skills = Object.keys(damage).filter(id => id !== 'hidden' && damage[id]>0).sort((a,b)=>damage[b]-damage[a]);
  if(hero.main_skill && hero.main_skill!=='hidden' && !skills.includes(hero.main_skill))skills.push(hero.main_skill);
  for(const id of skills){
    ch.mainSkill=id;
    try {
      const r=window.BOSim.calcSkill(gd,ch,id,{enemyRarity:'boss',enemyLevel,ruptureLevel:rl||undefined,curses});
      if(r && !r.error && !r.unsupported && Number.isFinite(r.totalDps) && r.totalDps>0) {
        for (const [label,value] of Object.entries({'Skill panel DPS':r.panelDps,'Average hit':r.hitAvg,'Average hit with crits':r.hitAvgCrit})) add('Offence',label,value);
        for (const [label,value] of Object.entries({'Crit chance (%)':r.crit?.chance,'Crit multiplier (%)':r.crit?.multi,'Uses per second':r.speed?.usesPerSec,'Hits per second':r.hits?.hitsPerSec})) add('Crit and speed',label,value);
        for (const key of ['poison','ignite','bleed','shock']) add('Ailments',key+' chance (%)',r.ailments?.[key]?.chance);
        for (const type of Object.keys(r.hit||{})) add('On the enemy',type+' resistance (%)',r.mitig?.[type]?.effRes);
        return [hero.hero,Math.round(r.totalDps),id,ehp,stats];
      }
    } catch { continue; }
  }
  return [hero.hero,null,null,ehp,stats];
})"""


def simulate(folder):
    path = pathlib.Path(folder) / "ladder.json"
    ladder = json.loads(path.read_text())
    heroes = [h for h in ladder["heroes"] if h.get("has_build") and h.get("build")]

    if not heroes:
        print("No published build profiles in this league")
        return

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
        # Reuse the character defence calculator supplied to Builder's ladder.
        page.add_init_script("""Object.defineProperty(window,'BOLadder',{
          configurable:true,set(factory){
            Object.defineProperty(window,'BOLadder',{configurable:true,writable:true,value:ctx=>{
              window.ladderDefence=ctx.defence; return factory(ctx);
            }});
          }
        });""")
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
                for uid, *result in page.evaluate(SIMULATE, batch):
                    estimates[uid] = result
                batch.clear()
        if batch:
            for uid, *result in page.evaluate(SIMULATE, batch):
                estimates[uid] = result
    if not any(result[0] for result in estimates.values()):
        raise RuntimeError("Builder returned no valid DPS estimates")
    for hero in ladder["heroes"]:
        hero["sim_dps"], hero["sim_skill"], hero["ehp"], hero["sim_stats"] = (
            estimates.get(hero["hero"], (None, None, None, {}))
        )
    path.write_text(json.dumps(ladder, separators=(",", ":")))
    print(
        f"Sim DPS available for {sum(result[0] is not None for result in estimates.values())}/{len(heroes)} heroes"
    )


if __name__ == "__main__":
    simulate(sys.argv[1])
