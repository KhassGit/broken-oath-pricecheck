import art from './art.json'
const local=new Set(["ash_greatspear_5", "ash_greatspear_6", "ash_katana_10", "ash_katana_11", "ash_katana_9", "greatspear_1", "greatspear_2", "greatspear_3", "greatspear_4", "greatspear_5", "greatspear_6", "katana_1", "katana_10", "katana_11", "katana_2", "katana_3", "katana_4", "katana_5", "katana_6", "katana_7", "katana_8", "katana_9"])
const coinNames={gold:'Gold',ember:'Ember',oathsteel:'Oathsteel',rune:'Glyph Shard',core_ember:'Core Ember',gloomsilver:'Gloomsilver',rivenstone:'Rivenstone'}
export function coinName(id){return coinNames[id]||id.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())}
export function coinIcon(id){return ['bog_amber', 'cog', 'core_ember', 'deepstone', 'ember', 'forgeheart', 'frost_iron', 'gloomsilver', 'gold', 'heartwood', 'oathcinder', 'oathshard', 'oathsteel', 'rivenstone', 'rivet', 'rune', 'sunstone', 'whetstone'].includes(id)?'./currency/'+id+'.png':''}

export function itemIcon(base='',uid=''){
 const unique=art.uniq[uid]||art.uniq[uid.replace(/_primal$/,'')]
 if(!unique&&local.has(base))return './items/'+base+'.webp'
 const id=unique||art.base[base]||art.rune[base.replace(/^rune_/,'')]||art.sup[base.replace(/^support_/,'')]
 return id?'https://builder.lilshrimper.dev/ic/'+encodeURIComponent(id)+'.webp':coinIcon(base)
}
