// node build.mjs release  -> gera update/ com um número de versão novo (é o que os celulares baixam)
// node build.mjs desktop  -> copia a versão atual para desktop/www (é o que vai dentro do programa do Windows)
// node build.mjs bundle   -> copia a versão atual para www/ (é o que vai dentro do APK)
import fs from 'node:fs';import crypto from 'node:crypto';
const SHELL=1; // aumente só quando o jogo passar a depender de algo novo dentro do APK
const cmd=process.argv[2];
if(cmd==='release'){
  let s=fs.readFileSync('game/index.html','utf8');
  const swap=(a,b)=>{if(s.split(a).length!==2)throw Error('não achei: '+a);s=s.replace(a,()=>b)};
  swap('initial-scale=1,maximum-scale=1','initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
  const old=fs.existsSync('update/version.json')?JSON.parse(fs.readFileSync('update/version.json')):{v:0};
  const sha256=crypto.createHash('sha256').update(s).digest('hex');
  if(old.sha256===sha256){console.log('Nada mudou. Versão',old.v);process.exit()}
  const v=old.v+1,file=`game-${v}.html`;fs.mkdirSync('update',{recursive:true});
  for(const f of fs.readdirSync('update'))if(/^game-\d+\.html$/.test(f)&&+f.match(/\d+/)[0]<v-1)fs.rmSync('update/'+f);
  fs.writeFileSync('update/'+file,s);fs.writeFileSync('update/version.json',JSON.stringify({v,shell:SHELL,file,sha256})+'\n');console.log('Versão',v,'pronta');
}else if(cmd==='bundle'){
  fs.rmSync('www',{recursive:true,force:true});fs.cpSync('assets','www',{recursive:true});
  const m=JSON.parse(fs.readFileSync('update/version.json'));fs.copyFileSync('update/'+m.file,'www/game.html');fs.copyFileSync('update/version.json','www/version.json');fs.copyFileSync('loader.html','www/index.html');
  const repo=process.env.GITHUB_REPOSITORY,base=process.env.SV_BASE||(repo?`https://raw.githubusercontent.com/${repo}/main/update/`:'');
  const g='android/app/google-services.json';let gid='';if(fs.existsSync(g))for(const c of JSON.parse(fs.readFileSync(g)).client)for(const o of c.oauth_client||[])if(o.client_type===3)gid=o.client_id;
  if(!gid)console.log('ATENÇÃO: falta o google-services.json, o login não vai abrir');
  fs.writeFileSync('www/config.js','self.SV_CONFIG='+JSON.stringify({shell:SHELL,base,push:gid?1:0,gid})+'\n');console.log('APK com a versão',m.v,'| atualizações em',base||'(nenhum endereço)');
}else if(cmd==='desktop'){
  const d='desktop/www/';fs.rmSync(d,{recursive:true,force:true});fs.cpSync('assets',d,{recursive:true});
  const m=JSON.parse(fs.readFileSync('update/version.json'));fs.copyFileSync('update/'+m.file,d+'game.html');fs.copyFileSync('update/version.json',d+'version.json');fs.copyFileSync('loader.html',d+'index.html');
  const repo=process.env.GITHUB_REPOSITORY||'williamfontanete/survilage',base=`https://raw.githubusercontent.com/${repo}/main/update/`;
  fs.writeFileSync(d+'config.js','self.SV_CONFIG='+JSON.stringify({shell:SHELL,base})+'\n');console.log('Windows com a versão',m.v);
}else throw Error('use release, bundle ou desktop');
