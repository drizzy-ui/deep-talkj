'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const PORT=Number(process.env.PORT||8765), HOST=process.env.HOST||'0.0.0.0';
const rooms=new Map(), sessions=new Map(), alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const id=()=>crypto.randomBytes(24).toString('base64url');
const persistent=typeof process.env.ROOM_SECRET==='string'&&process.env.ROOM_SECRET.length>=32;
const roomSecret=persistent?process.env.ROOM_SECRET:crypto.randomBytes(32);
const encode=b=>Array.from(b,x=>alphabet[x%32]).join('');
function signature(base){return encode(crypto.createHmac('sha256',roomSecret).update(base).digest().subarray(0,16));}
function code(){let base,s;do{base=encode(crypto.randomBytes(16));s=base+signature(base)}while(rooms.has(s));return s;}
function validCode(s){return /^[A-HJ-NP-Z2-9]{32}$/.test(s)&&crypto.timingSafeEqual(Buffer.from(s.slice(16)),Buffer.from(signature(s.slice(0,16))));}

let iceServers=[{urls:'stun:stun.l.google.com:19302'}];
try{if(process.env.ICE_SERVERS_JSON){const v=JSON.parse(process.env.ICE_SERVERS_JSON);if(Array.isArray(v))iceServers=v;}}catch(e){console.error('ICE_SERVERS_JSON invalid; using STUN default.');}
const MAX=8; const publicDir=path.join(__dirname,'public');
function json(res,n,data){res.writeHead(n,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function send(p,type,data){const msg={type,...data};if(p.stream&&!p.stream.destroyed){p.stream.write('data: '+JSON.stringify(msg)+'\n\n');}else {p.queue.push(msg);if(p.queue.length>300)p.queue.shift();}}
function member(p){return {id:p.id,name:p.name,muted:p.muted,deaf:p.deaf};}
function broadcast(room,type,data,except){for(const p of room.people.values())if(p.id!==except)send(p,type,data);}
function remove(p){if(!sessions.has(p.token))return; sessions.delete(p.token);const r=p.room;r.people.delete(p.id);if(p.stream){p.stream.end();p.stream=null;}broadcast(r,'leave',{id:p.id});if(!r.people.size)rooms.delete(r.code);}
function auth(req){const h=req.headers.authorization||'';return sessions.get(h.startsWith('Bearer ')?h.slice(7):'');}
async function body(req){let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>100000)throw Object.assign(new Error('Anfrage zu groß.'),{status:413});chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString()||'{}')}catch{throw Object.assign(new Error('Ungültige Anfrage.'),{status:400});}}
const limits=new Map();function limited(req){const k=req.socket.remoteAddress, now=Date.now();let l=limits.get(k);if(!l||now-l.start>60000){l={start:now,count:0};limits.set(k,l);}return ++l.count>120;}
const assets={'/':['index.html','text/html; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/icon.svg':['icon.svg','image/svg+xml']};
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');const route=u.pathname;
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','microphone=(self), camera=()');
 if(req.method==='GET'&&assets[route]){const [f,t]=assets[route];res.writeHead(200,{'Content-Type':t,'Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; media-src 'self' blob:; frame-ancestors 'none'"});return res.end(fs.readFileSync(path.join(publicDir,f)));}
 if(req.method==='GET'&&route==='/health')return json(res,200,{ok:true,app:"Deep Talkj",version:3,persistent});
 if(req.method==='GET'&&route==='/api/events'){
  const p=sessions.get(u.searchParams.get('token'));if(!p)return json(res,401,{error:'Sitzung abgelaufen.'});
  if(p.stream)p.stream.end();p.stream=res;p.last=Date.now();res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.flushHeaders();res.write(': connected\n\n');for(const m of p.queue)res.write('data: '+JSON.stringify(m)+'\n\n');p.queue=[];res.on('close',()=>{if(p.stream===res){p.stream=null;p.last=Date.now();}});return;
 }
 if(req.method!=='POST'||!route.startsWith('/api/'))return json(res,404,{error:'Nicht gefunden.'});
 if(req.headers['content-type']?.split(';')[0]!=='application/json')return json(res,415,{error:'JSON erforderlich.'});
 const d=await body(req);
 if(route==='/api/join'){
  if(limited(req))return json(res,429,{error:'Zu viele Anfragen. Bitte später erneut versuchen.'});
  if(sessions.size>=500)return json(res,503,{error:'Server ist voll.'});
  const name=typeof d.name==='string'?d.name.trim().slice(0,24):'';if(!name)return json(res,400,{error:'Bitte gib einen Namen ein.'});
  let r; if(d.create===true){r={code:code(),people:new Map(),created:Date.now()};rooms.set(r.code,r);}else{const c=String(d.code||'').replace(/[\s-]/g,'').toUpperCase();r=rooms.get(c);if(!r&&validCode(c)){r={code:c,people:new Map(),created:Date.now()};rooms.set(c,r);}if(!r)return json(res,404,{error:'Raum nicht gefunden. Prüfe deinen Einladungscode.'});}
  if(r.people.size>=MAX)return json(res,409,{error:'Dieser Raum ist voll (8 Personen).'});
  const p={id:id(),token:id(),name,muted:!!d.muted,deaf:!!d.deaf,room:r,queue:[],stream:null,last:Date.now(),rate:{start:Date.now(),count:0}};
  const peers=[...r.people.values()].map(member);r.people.set(p.id,p);sessions.set(p.token,p);broadcast(r,'join',{person:member(p)},p.id);return json(res,200,{id:p.id,token:p.token,code:r.code,peers,iceServers,persistent});
 }
 const p=auth(req);if(!p)return json(res,401,{error:'Sitzung abgelaufen.'});p.last=Date.now();const r=p.room;
 if(route==='/api/heartbeat')return json(res,200,{ok:true});
 if(route==='/api/leave'){remove(p);return json(res,200,{ok:true});}
 if(Date.now()-p.rate.start>10000)p.rate={start:Date.now(),count:0};if(++p.rate.count>300)return json(res,429,{error:'Zu viele Nachrichten.'});
 if(route==='/api/signal'){const other=r.people.get(d.to);if(!other||other===p)return json(res,404,{error:'Teilnehmer nicht verfügbar.'});if(!d.signal||typeof d.signal!=='object')return json(res,400,{error:'Signal fehlt.'});send(other,'signal',{from:p.id,signal:d.signal});return json(res,200,{ok:true});}
 if(route==='/api/state'){p.muted=!!d.muted;p.deaf=!!d.deaf;broadcast(r,'state',{person:member(p)});return json(res,200,{ok:true});}
 if(route==='/api/chat'){const text=typeof d.text==='string'?d.text.trim().slice(0,500):'';if(!text)return json(res,400,{error:'Leere Nachricht.'});broadcast(r,'chat',{from:p.id,name:p.name,text,time:Date.now()});return json(res,200,{ok:true});}
 return json(res,404,{error:'Nicht gefunden.'});
 }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Serverfehler.'});else res.end();if(!e.status)console.error(e.message);}});
setInterval(()=>{const now=Date.now();for(const p of sessions.values()){if(p.stream&&!p.stream.destroyed)p.stream.write(': ping\n\n');else if(now-p.last>35000)remove(p);}for(const [k,l] of limits)if(now-l.start>120000)limits.delete(k);},10000).unref();
server.listen(PORT,HOST,()=>console.log(`Deep Talkj läuft: http://localhost:${PORT}`));
