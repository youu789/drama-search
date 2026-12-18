import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {read,publicData,redact} from '../lib.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'docs');fs.mkdirSync(out,{recursive:true});
let html=fs.readFileSync(path.join(root,'public/index.html'),'utf8')
 .replace('href="/style.css"','href="./style.css"')
 .replace('href="/" class="logo"','href="./" class="logo"')
 .replace('src="/app.js"','src="./app.js"');
let js=fs.readFileSync(path.join(root,'public/app.js'),'utf8')
 .replace("fetch('/api')","fetch('./index-data.json')")
 .replace("btn.onclick=()=>detail(e,play);actions.append(btn)","if(play&&!all.videos.find(v=>v.id===e.video_id)?.available){btn.textContent='未提供视频';btn.disabled=true}else{btn.onclick=()=>detail(e,play)}actions.append(btn)")
 .replace("player.pause();player.removeAttribute('src')","player.hidden=!v?.available;$('stop').closest('label').hidden=!v?.available;player.pause();player.removeAttribute('src')");
let source=read(path.join(root,'demo/store.json')),data=redact(publicData(source));
data.events=data.events.map(e=>({...e,screenshot_available:false}));
data.videos=data.videos.map(v=>({...v,available:false}));
const json=JSON.stringify(data);
if(/[A-Za-z]:[\\/]/.test(json))throw Error('Local path in public data');
fs.writeFileSync(path.join(out,'index.html'),html);fs.writeFileSync(path.join(out,'app.js'),js);
fs.copyFileSync(path.join(root,'public/style.css'),path.join(out,'style.css'));
fs.appendFileSync(path.join(out,'style.css'),'\n[hidden]{display:none!important}button:disabled{cursor:default;opacity:.5;filter:none}\n');
fs.writeFileSync(path.join(out,'index-data.json'),json);fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log(JSON.stringify({directory:'docs',events:data.events.length,media:false}));
