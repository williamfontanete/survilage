const {contextBridge,ipcRenderer}=require('electron');
let fecha=null;ipcRenderer.on('fechar',()=>fecha?fecha():ipcRenderer.send('pode'));
contextBridge.exposeInMainWorld('SVPC',{login:u=>ipcRenderer.invoke('login',u),cheia:()=>ipcRenderer.send('cheia'),sai:()=>ipcRenderer.send('sai'),pode:()=>ipcRenderer.send('pode'),aoFechar:f=>{fecha=f}});
