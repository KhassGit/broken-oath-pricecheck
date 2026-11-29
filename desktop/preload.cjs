const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('oath',{
 listen:callback=>{ipcRenderer.on('overlay-data',(_,data)=>callback(data));ipcRenderer.send('overlay-ready')},
 pick:data=>ipcRenderer.send('pick-item',data),
 control:action=>ipcRenderer.send('overlay-control',action)
})
