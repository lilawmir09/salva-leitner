const {app,BrowserWindow,shell}=require('electron');
const path=require('path');
function createWindow(){
  const win=new BrowserWindow({width:1100,height:800,autoHideMenuBar:true,webPreferences:{contextIsolation:true,webSecurity:false}});
  const fs=require('fs');const local=path.join(__dirname,'index.html');win.loadFile(fs.existsSync(local)?local:path.join(__dirname,'..','index.html'));
  win.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url);return{action:'deny'};});
}
app.whenReady().then(createWindow);
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});
