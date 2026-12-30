// Survilage no Windows: abre o jogo numa janela, faz o login pelo navegador e guarda antes de fechar
const {app,BrowserWindow,ipcMain,protocol,shell,Menu,session}=require('electron');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const WWW=path.join(__dirname,'www'),PORTA=47813,LOGIN='https://grglzqblrgdykdgmssmc.supabase.co/auth/v1/authorize?',BASE='app://survilage/';
const TIPO={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
app.setName('Survilage');
// coberta por outra janela, a vila continua. So minimizar conta como sair
app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,codeCache:true}}]);
if(!app.requestSingleInstanceLock())app.quit();
let win=null,saindo=false,login=null;
const fora=u=>{try{if(new URL(u).protocol==='https:')shell.openExternal(u)}catch(e){}};
const minha=e=>!!win&&e.sender===win.webContents&&(e.senderFrame?.url||'').startsWith(BASE);
const pagina=(t,p)=>`<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>Survilage</title><style>body{margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#14203a;color:#fff2d8;font:20px system-ui}h1{font-size:34px;margin:0 0 8px}p{margin:0}</style><h1>${t}</h1><p>${p}</p></html>`;
function fimLogin(r){if(!login)return;const l=login;login=null;clearTimeout(l.tm);for(const s of l.srv){s.close();s.closeAllConnections()}l.ok(r)}
// a resposta do Google volta para uma porta que so existe neste computador, e so enquanto o login esta aberto
async function entrar(url){
  fimLogin({outro:1});
  return new Promise(async ok=>{
    const l=login={ok,srv:[],tm:setTimeout(()=>fimLogin({erro:'tempo'}),3e5)};
    const h=(q,r)=>{const u=new URL(q.url,'http://localhost:'+PORTA);if(u.pathname!=='/volta'){r.writeHead(404);return r.end()}
      const code=u.searchParams.get('code'),er=u.searchParams.get('error_description')||u.searchParams.get('error');r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',Connection:'close'});
      r.end(code?pagina('Pronto!','Pode fechar esta aba e voltar para o Survilage.'):pagina('Não deu certo','Volte para o Survilage e tente de novo.'),()=>{fimLogin(code?{code}:{erro:u.searchParams.get('error')==='access_denied'?'negado':String(er||'').slice(0,160)});if(win){if(win.isMinimized())win.restore();win.show();win.focus()}})};
    const abre=ip=>new Promise(f=>{const s=http.createServer(h);s.once('error',()=>f(0));s.listen(PORTA,ip,()=>{l.srv.push(s);f(1)})});
    const a=await abre('127.0.0.1');await abre('::1');
    if(login!==l){for(const s of l.srv)s.close();return}
    if(!a)return fimLogin({erro:'porta'});
    shell.openExternal(url).catch(()=>fimLogin({erro:'navegador'}));
  });
}
const EST=()=>path.join(app.getPath('userData'),'janela.json');
function criar(){
  let e={};try{e=JSON.parse(fs.readFileSync(EST(),'utf8'))}catch(x){}
  win=new BrowserWindow({width:e.width||1280,height:e.height||760,x:e.x,y:e.y,minWidth:480,minHeight:480,backgroundColor:'#14203a',title:'Survilage',icon:path.join(__dirname,'icone','icon.png'),autoHideMenuBar:true,show:false,
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}});
  if(e.max)win.maximize();if(e.cheia)win.setFullScreen(true);
  win.once('ready-to-show',()=>win.show());
  const w=win.webContents;w.setWindowOpenHandler(({url})=>{fora(url);return{action:'deny'}});
  w.on('will-navigate',(ev,u)=>{if(!u.startsWith(BASE)){ev.preventDefault();fora(u)}});
  w.on('render-process-gone',()=>{if(!saindo)w.reload()});
  win.on('close',ev=>{
    try{const b=win.getNormalBounds();fs.writeFileSync(EST(),JSON.stringify({...b,max:win.isMaximized(),cheia:win.isFullScreen()}))}catch(x){}
    if(saindo)return;ev.preventDefault();saindo=true;w.send('fechar');setTimeout(()=>win&&win.hide(),60);setTimeout(()=>app.exit(0),8000)});
  win.on('closed',()=>{win=null});
  win.loadURL(BASE+'index.html');
}
app.whenReady().then(()=>{
  Menu.setApplicationMenu(null);
  protocol.handle('app',async r=>{const u=new URL(r.url),n=u.pathname.slice(1)||'index.html';if(u.host!=='survilage'||!/^[\w-]+\.(html|js|json|png)$/.test(n))return new Response('',{status:404});
    try{return new Response(await fs.promises.readFile(path.join(WWW,n)),{headers:{'Content-Type':TIPO[path.extname(n)],'Cache-Control':'no-store'}})}catch(e){return new Response('',{status:404})}});
  session.defaultSession.setPermissionRequestHandler((w,p,f)=>f(p==='clipboard-sanitized-write'||p==='fullscreen'));
  ipcMain.handle('login',(e,url)=>minha(e)&&typeof url==='string'&&url.startsWith(LOGIN)?entrar(url):{erro:'endereço'});
  ipcMain.on('cheia',e=>{if(minha(e))win.setFullScreen(!win.isFullScreen())});
  ipcMain.on('sai',e=>{if(minha(e))win.close()});
  ipcMain.on('pode',e=>{if(minha(e)&&saindo)app.exit(0)});
  criar();
});
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus()}});
app.on('window-all-closed',()=>app.quit());
