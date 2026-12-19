import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from './server.mjs';

const page=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>访问映迹</title><body style="font:16px system-ui;background:#101713;color:#e9ece7;max-width:360px;margin:15vh auto;padding:24px"><h1>映迹</h1><p>请输入共享密码</p><form method="post" action="/login"><input name="password" type="password" required maxlength="256" autocomplete="current-password" aria-label="共享密码" style="box-sizing:border-box;width:100%;padding:14px"><button style="margin-top:16px;padding:12px 24px">进入网站</button></form></body></html>`;
const digest=s=>crypto.createHash('sha256').update(s).digest();
export function createProtectedServer(store,{password=process.env.SITE_PASSWORD,secure=process.env.RENDER==='true'||process.env.NODE_ENV==='production',ttl=8*60*60*1000,maxAttempts=20}={}){
 const app=createServer(store),sessions=new Map();let attempts=0,windowEnds=0;
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/healthz'){res.writeHead(200);return res.end('ok')}
  if(!password||password.length<16){res.writeHead(503);return res.end('Access password is not configured')}
  const now=Date.now();for(const [id,expiry]of sessions)if(expiry<=now)sessions.delete(id);
  const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('scene_session='))?.slice(14);
  const authenticated=!!cookie&&sessions.has(cookie);
  function sameOrigin(){if(!req.headers.origin)return false;try{return new URL(req.headers.origin).host===req.headers.host}catch{return false}}
  const cookieValue=(id,age)=>`scene_session=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`;
  if(url.pathname==='/login'&&req.method==='POST'){
   if(!sameOrigin()){res.writeHead(403);return res.end('Forbidden')}
   if(now>windowEnds){attempts=0;windowEnds=now+10*60*1000}
   if(attempts>=maxAttempts){res.writeHead(429,{'Retry-After':String(Math.ceil((windowEnds-now)/1000))});return res.end('Too many attempts. Try again later.')}
   attempts++;let body='';try{for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>4096){res.writeHead(413);return res.end('Too large')}}}catch{return res.end()}
   const submitted=new URLSearchParams(body).get('password')||'';
   if(!crypto.timingSafeEqual(digest(submitted),digest(password))){res.writeHead(401,{'Content-Type':'text/html; charset=utf-8'});return res.end(page.replace('<p>请输入共享密码</p>','<p>密码不正确，请重试</p>'))}
   if(sessions.size>=1000)sessions.delete(sessions.keys().next().value);
   const id=crypto.randomBytes(32).toString('hex');sessions.set(id,Date.now()+ttl);if(cookie)sessions.delete(cookie);
   res.writeHead(303,{'Set-Cookie':cookieValue(id,Math.floor(ttl/1000)),Location:'/'});return res.end();
  }
  if(url.pathname==='/logout'&&req.method==='POST'){
   if(!sameOrigin()){res.writeHead(403);return res.end('Forbidden')}
   if(cookie)sessions.delete(cookie);res.writeHead(303,{'Set-Cookie':cookieValue('',0),Location:'/'});return res.end();
  }
  if(!authenticated){if(url.pathname==='/'&&['GET','HEAD'].includes(req.method)){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(req.method==='HEAD'?'':page)}res.writeHead(401);return res.end('Password required')}
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self'; media-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  app.emit('request',req,res);
 });
}
if(process.argv[1]===fileURLToPath(import.meta.url))createProtectedServer(path.resolve(process.env.DATA_DIR||'data','store.json')).listen(Number(process.env.PORT||18767),process.env.HOST||'127.0.0.1',()=>console.log('Protected website listening'));
