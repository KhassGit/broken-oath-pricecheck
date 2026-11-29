const {autoUpdater:u}=require('electron-updater')
exports.setup=(send,version)=>{
 let state,busy=false
 const set=(message,action='')=>{state={kind:'update',message,action};send(state)}
 u.autoDownload=false
 u.autoInstallOnAppQuit=false
 u.on('checking-for-update',()=>set('Проверяю GitHub…'))
 u.on('update-not-available',()=>set('v'+version+' · актуально','check'))
 u.on('update-available',i=>set('Скачать v'+i.version,'download'))
 u.on('download-progress',p=>set('Загрузка '+Math.floor(p.percent)+'%'))
 u.on('update-downloaded',()=>set('Установить и перезапустить','install'))
 u.on('error',()=>set('Повторить проверку GitHub','check'))
 async function run(action){
  if(action==='state'){if(state)send(state);else await run('check');return}
  if(busy||(state&&action!==state.action))return
  busy=true
  try{
   if(action==='check')await u.checkForUpdates()
   if(action==='download')await u.downloadUpdate()
   if(action==='install')u.quitAndInstall(true,true)
  }catch{set('Повторить проверку GitHub','check')}finally{busy=false}
 }
 return run
}
