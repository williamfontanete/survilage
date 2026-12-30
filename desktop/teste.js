// abre o programa pronto, confere jogo, login pelo navegador (com resposta falsa) e fechamento
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const exe=process.env.EXE||path.join(__dirname,'saida','win-unpacked','Survilage.exe'),args=(process.env.ARGS||'').split(' ').filter(Boolean),dados=fs.mkdtempSync(path.join(os.tmpdir(),'sv-'));
const dorme=t=>new Promise(r=>setTimeout(r,t)),falha=t=>{console.error('FALHOU:',t);process.exitCode=1};
(async()=>{
  const p=spawn(exe,[...args,'--remote-debugging-port=9333','--user-data-dir='+dados],{stdio:'inherit'});let fim=null;p.on('exit',c=>fim={c});
  let alvo=null;for(let i=0;i<60&&!alvo;i++){await dorme(1000);try{alvo=(await(await fetch('http://127.0.0.1:9333/json')).json()).find(x=>x.type==='page'&&x.url.startsWith('app://'))}catch(e){}}
  if(!alvo){falha('a janela não abriu');p.kill();return}
  await dorme(6000);const ws=new WebSocket(alvo.webSocketDebuggerUrl);await new Promise((a,b)=>{ws.onopen=a;ws.onerror=b});let n=0;const esp={};ws.onmessage=e=>{const m=JSON.parse(e.data);if(esp[m.id])esp[m.id](m.result)};
  const cdp=(method,params={})=>new Promise(r=>{esp[++n]=r;ws.send(JSON.stringify({id:n,method,params}))}),js=async x=>{const r=await cdp('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});return r.exceptionDetails?'ERRO '+JSON.stringify(r.exceptionDetails.exception):r.result.value};
  const foto=async f=>fs.writeFileSync(f,Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'));
  const a=await js("JSON.stringify([!!self.SVPC,self.SV&&SV.v,typeof PC!='undefined'&&PC,document.querySelector('#muro').innerText.replace(/\\s+/g,' ')])");console.log('abertura',a);if(!/true,\d+,true,"Entre para jogar/.test(a))falha('tela de entrada');await foto('foto1.png');
  const l=js("SVPC.login('https://grglzqblrgdykdgmssmc.supabase.co/auth/v1/authorize?provider=teste').then(JSON.stringify)");await dorme(2500);const r=await fetch('http://localhost:47813/volta?code=abc123');console.log('volta',r.status,(await r.text()).includes('Pronto!'));const lr=await l;console.log('login',lr);if(lr!=='{"code":"abc123"}')falha('login');
  console.log('endereço errado',await js("SVPC.login('https://exemplo.com').then(JSON.stringify)"));
  await js("[...document.querySelectorAll('#muro button')].find(b=>/sem conta/.test(b.textContent)).click()");await dorme(500);await js("document.querySelector('[data-c=\"1\"]').click()");await dorme(400);await js("document.querySelector('#muro form').requestSubmit()");await dorme(900);await js("document.querySelector('[data-q=eu]').click()");await dorme(2500);
  const j=await js("JSON.stringify([st.quem,Z,innerWidth,innerHeight,Object.keys(localStorage).filter(k=>/^sv-m-/.test(k)).length])");console.log('jogo',j);if(!j.startsWith('["eu"'))falha('mundo sem conta');await foto('foto2.png');
  const t=Date.now();js("SVPC.sai()");for(let i=0;i<100&&!fim;i++)await dorme(100);console.log('fechou em',Date.now()-t,'ms',fim);if(!fim||Date.now()-t>7000){falha('fechamento');p.kill()}process.exit();
})().catch(e=>{falha(e.stack);process.exit()});
