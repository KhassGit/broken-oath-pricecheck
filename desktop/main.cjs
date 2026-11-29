const { app, BrowserWindow, ipcMain, screen } = require('electron')
const { spawn } = require('node:child_process')
const readline = require('node:readline')
const path = require('node:path')
let win, worker, latestCatalog, latestItem
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if(win){ win.show(); win.focus() } })
  app.whenReady().then(() => {
    const area=screen.getPrimaryDisplay().workAreaSize
    win=new BrowserWindow({width:Math.min(area.width,470),height:Math.min(area.height,740),
      minWidth:345,minHeight:360,frame:false,transparent:true,hasShadow:false,
      alwaysOnTop:true,show:false,autoHideMenuBar:true,
      webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
    win.webContents.on('will-navigate',event=>event.preventDefault())
    win.once('ready-to-show',()=>win.show())
    function send(data){
      if(!win.isDestroyed())win.webContents.send('overlay-data',data)
    }
    ipcMain.on('overlay-ready',()=>{
      if(latestCatalog)send(latestCatalog)
      if(latestItem)send(latestItem)
    })
    ipcMain.on('overlay-control',(_,action)=>{
      if(action==='hide')win.hide()
      if(action==='close')app.quit()
    })
    ipcMain.on('pick-item',(_,data)=>{
      if(data&&typeof data.base==='string'&&typeof data.uid==='string'&&worker?.stdin.writable)
        worker.stdin.write(JSON.stringify({type:'item',base:data.base,uid:data.uid,rarity:data.rarity})+'\n')
    })
    win.loadFile(path.join(__dirname,'dist/index.html'))
    const replay=process.argv.find(s=>s.startsWith('--tooltip-file='))
    worker=spawn(path.join(process.resourcesPath,'scanner','scanner.exe'),replay?['--tooltip-file',replay.slice(15)]:[],{windowsHide:true,stdio:['pipe','pipe','ignore']})
    function failed(message){send({kind:'status',message});if(!win.isDestroyed())win.show()}
    worker.on('error',e=>failed('Не запустился модуль распознавания: '+e.message))
    worker.on('exit',()=>{if(!app.isQuitting)failed('Модуль распознавания остановился. Перезапусти оверлей.')})
    readline.createInterface({input:worker.stdout}).on('line',line=>{
      let data;try{data=JSON.parse(line)}catch{return}
      if(data.kind==='catalog')latestCatalog=data
      if(data.kind==='item')latestItem=data
      if(data.kind==='unreadable')latestItem=null
      send(data)
      if(data.kind==='unreadable'||(data.kind==='item'&&data.source==='ocr'&&!data.background)){
        const cursor=screen.getCursorScreenPoint(), bounds=screen.getDisplayNearestPoint(cursor).workArea
        const [w,h]=win.getSize(), gap=18
        const x=cursor.x-bounds.x>bounds.width/2?cursor.x-w-gap:cursor.x+gap
        const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
        win.setPosition(clamp(x,bounds.x,bounds.x+bounds.width-w),clamp(cursor.y-75,bounds.y,bounds.y+bounds.height-h))
        win.show();win.focus()
      }
    })
    win.on('closed',()=>app.quit())
  })
  app.on('before-quit',()=>{app.isQuitting=true;worker?.stdin.end()})
}

