const { app, BrowserWindow, ipcMain, screen, Tray, Menu, shell } = require('electron')
const { spawn } = require('node:child_process')
const readline = require('node:readline')
const path = require('node:path')
let marketWindow,tray, win, worker, latestCatalog, latestItem
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if(win){ win.show(); win.focus() } })
  app.whenReady().then(() => {
    const overlayHeight=area=>Math.max(360,Math.min(1160,area.height-16))
    const area=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workAreaSize
    let monitorHeight=area.height
    win=new BrowserWindow({width:Math.min(area.width,470),height:overlayHeight(area),
      minWidth:345,minHeight:360,frame:false,transparent:true,hasShadow:false,
      icon:path.join(__dirname,"dist/oath.ico"),skipTaskbar:true,alwaysOnTop:true,show:false,autoHideMenuBar:true,
      webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
    win.webContents.on('will-navigate',event=>event.preventDefault())
    const showOverlay=()=>{win.show();win.focus()}
    let target
    function openMarket(){
      if(marketWindow&&!marketWindow.isDestroyed()){marketWindow.show();marketWindow.focus();return}
      const area=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
      const width=Math.min(1120,Math.floor(area.width*.88)),height=Math.min(760,Math.floor(area.height*.85))
      marketWindow=new BrowserWindow({x:Math.round(area.x+(area.width-width)/2),y:Math.round(area.y+(area.height-height)/2),width,height,minWidth:550,minHeight:400,frame:false,fullscreenable:false,alwaysOnTop:true,backgroundColor:'#141923',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}})
      marketWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}))
      marketWindow.webContents.on('will-navigate',event=>event.preventDefault())
      marketWindow.on('closed',()=>marketWindow=null)
      marketWindow.loadFile(path.join(__dirname,'dist/index.html'),{query:{economy:'1'}})
    }
    function openSection(section){
      target={kind:'section',section}
      if(marketWindow&&!marketWindow.isDestroyed())marketWindow.webContents.send('overlay-data',target)
      openMarket()
    }
    tray=new Tray(path.join(__dirname,'dist/tray.png'))
    tray.setToolTip('Oath Pricecheck · Ctrl+D')
    const trayLabels={
      ru:['Открыть прайсчек','Рынок','Ладдер','Скрыть окно','Выход'],en:['Open price check','Market','Ladder','Hide window','Quit'],
      zh:['打开估价','市场','排行榜','隐藏窗口','退出'],ko:['가격 확인 열기','시장','래더','창 숨기기','종료']}
    function setTray(language){
      const labels=trayLabels[language]||trayLabels.ru
      tray.setContextMenu(Menu.buildFromTemplate([
        {label:labels[0],click:showOverlay},{label:({ru:'Поиск предметов',en:'Item search',zh:'物品搜索',ko:'아이템 검색'})[language]||'Item search',click:startTrade},{label:labels[1],click:()=>openSection('market')},{label:labels[2],click:()=>openSection('ladder')},
        {label:labels[3],click:()=>win.hide()},{type:'separator'},{label:labels[4],click:()=>app.quit()}
      ]))
    }
    setTray('ru')
    function startTrade(){showOverlay();if(worker?.stdin.writable)worker.stdin.write(JSON.stringify({type:'trade-search'})+'\n')}
    tray.on('click',showOverlay)
    win.on('blur',()=>{if(!app.isQuitting)win.hide()})
    win.once('ready-to-show',()=>win.show())
    function send(data){
      if(!win.isDestroyed())win.webContents.send('overlay-data',data)
    }
    const updates=require('./updater.cjs').setup(send,app.getVersion())
    ipcMain.on('overlay-ready',event=>{
      if(event.sender===marketWindow?.webContents){if(latestCatalog)event.sender.send('overlay-data',latestCatalog);if(target)event.sender.send('overlay-data',target);return}
      updates('state')
      if(latestCatalog)send(latestCatalog)
      if(latestItem)send(latestItem)
    })
    ipcMain.on('overlay-control',(_,action)=>{
      if(['check','download','install'].includes(action))updates(action)
      if(typeof action==='string'&&action.startsWith('lang-'))setTray(action.slice(5))
      if(action==='search-rows' && _.sender===win.webContents && worker?.stdin.writable)worker.stdin.write(JSON.stringify({type:action})+'\n')
      if(action==='trade-search')startTrade()
      if(action==='market')openSection('market')
      if(action==='ladder')openSection('ladder')
      if(action==='hide')win.hide()
      if(action==='close')win.hide()
    })
    ipcMain.on('market-trend',(event,selection)=>{
      if(event.sender!==win.webContents||selection?.base!==latestItem?.base)return
      target={...selection,kind:'trend'}
      if(marketWindow&&!marketWindow.isDestroyed())marketWindow.webContents.send('overlay-data',target)
      openMarket()
    })
    ipcMain.on('open-build',(event,code)=>{
      if(event.sender===marketWindow?.webContents&&typeof code==='string'&&/^BOP1\.[A-Za-z0-9_-]{1,100000}$/.test(code))
        shell.openExternal('https://builder.lilshrimper.dev/build/character/#build='+code)
    })
    ipcMain.on('appraise',(event,data)=>{
      if(event.sender!==marketWindow?.webContents||!Array.isArray(data?.items)||data.items.length>100||!worker?.stdin.writable)return
      worker.stdin.write(JSON.stringify({type:'appraise',hero:data.hero,items:data.items})+'\n')
    })
    ipcMain.on('market-lots',(event,selection)=>{
      if(event.sender!==marketWindow?.webContents||!worker?.stdin.writable)return
      if(!['base','uid','rarity'].every(k=>typeof selection?.[k]==='string'))return
      worker.stdin.write(JSON.stringify({...selection,type:'market-lots'})+'\n')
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
      if(data.kind==='market-lots'||data.kind==='appraisal'){marketWindow?.webContents.send('overlay-data',data);return}
      if(data.kind==='catalog'){latestCatalog=data;marketWindow?.webContents.send('overlay-data',data)}
      if(data.kind==='item')latestItem=data
      if(data.kind==='unreadable')latestItem=null
      send(data)
      if(data.kind==='scanning'||(replay && data.kind==='item'&&!data.background)){
        const cursor=data.kind==='scanning'?screen.screenToDipPoint({x:data.x,y:data.y}):screen.getCursorScreenPoint()
        const bounds=screen.getDisplayNearestPoint(cursor).workArea
        if(bounds.height!==monitorHeight){win.setSize(win.getSize()[0],overlayHeight(bounds));monitorHeight=bounds.height}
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

