const { app, BrowserWindow, ipcMain, screen, Tray, Menu } = require('electron')
const { spawn } = require('node:child_process')
const readline = require('node:readline')
const path = require('node:path')
let tray, win, worker, latestCatalog, latestItem
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if(win){ win.show(); win.focus() } })
  app.whenReady().then(() => {
    const area=screen.getPrimaryDisplay().workAreaSize
    win=new BrowserWindow({width:Math.min(area.width,470),height:Math.min(area.height,740),
      minWidth:345,minHeight:360,frame:false,transparent:true,hasShadow:false,
      icon:path.join(__dirname,"dist/oath.ico"),skipTaskbar:true,alwaysOnTop:true,show:false,autoHideMenuBar:true,
      webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
    win.webContents.on('will-navigate',event=>event.preventDefault())
    const showOverlay=()=>{win.show();win.focus()}
    tray=new Tray(path.join(__dirname,'dist/tray.png'))
    tray.setToolTip('Oath Pricecheck · Ctrl+D')
    tray.setContextMenu(Menu.buildFromTemplate([
      {label:'Открыть прайсчек',click:showOverlay},
      {label:'Скрыть окно',click:()=>win.hide()},
      {type:'separator'},
      {label:'Выход',click:()=>app.quit()}
    ]))
    tray.on('click',showOverlay)
    win.on('blur',()=>{if(!app.isQuitting)win.hide()})
    win.once('ready-to-show',()=>win.show())
    function send(data){
      if(!win.isDestroyed())win.webContents.send('overlay-data',data)
    }
    const updates=require('./updater.cjs').setup(send,app.getVersion())
    ipcMain.on('overlay-ready',()=>{
      updates('state')
      if(latestCatalog)send(latestCatalog)
      if(latestItem)send(latestItem)
    })
    ipcMain.on('overlay-control',(_,action)=>{
      if(['check','download','install'].includes(action))updates(action)
      if(action==='hide')win.hide()
      if(action==='close')win.hide()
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
      if(data.kind==='scanning'||(replay && data.kind==='item'&&!data.background)){
        const cursor=data.kind==='scanning'?screen.screenToDipPoint({x:data.x,y:data.y}):screen.getCursorScreenPoint()
        const bounds=screen.getDisplayNearestPoint(cursor).workArea
        const [w,h]=win.getSize()
        const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
        const centerX=bounds.x+(bounds.width-w)/2, centerY=bounds.y+(bounds.height-h)/2
        const towardCenter=(pointer,center)=>Math.round(center+0.3*(pointer-center))
        win.setPosition(clamp(towardCenter(cursor.x-w/2,centerX),bounds.x,bounds.x+bounds.width-w),clamp(towardCenter(cursor.y-h/2,centerY),bounds.y,bounds.y+bounds.height-h))
        win.setAlwaysOnTop(true,'screen-saver')
        win.show();win.focus()
      }
    })
    win.on('closed',()=>app.quit())
  })
  app.on('before-quit',()=>{app.isQuitting=true;worker?.stdin.end()})
}

