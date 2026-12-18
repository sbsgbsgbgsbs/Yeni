// Tek dosya: sunucu + sohbet sayfası + admin paneli. Çalıştır: npm install && node index.js
const INDEX_HTML = "<!DOCTYPE html>\n<html lang=\"tr\"><head><meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Sohbet</title>\n<style>\n*{box-sizing:border-box}body{margin:0;font:15px system-ui,sans-serif;background:#0f1419;color:#e7e9ea;height:100dvh}\nbutton,input{font:inherit}input{background:#1b232c;border:1px solid #2f3b47;color:inherit;border-radius:8px;padding:10px 12px;width:100%}\nbutton{background:#2f7df6;color:#fff;border:0;border-radius:8px;padding:9px 14px;cursor:pointer}button.g{background:#2a3541}button.r{background:#d93a4a}button.ok{background:#1f9d55}\n#gate{display:flex;align-items:center;justify-content:center;height:100%}\n#gate form{background:#161d25;padding:28px;border-radius:14px;width:min(360px,92vw);display:grid;gap:12px}\n#gate h2{margin:0 0 4px}.hint{color:#8b98a5;font-size:13px}.err{color:#ff6b7a;min-height:18px;font-size:13px}\n#app{display:none;height:100%;grid-template-columns:230px 1fr}\n#side{background:#161d25;border-right:1px solid #232e3a;overflow:auto;display:flex;flex-direction:column}\n#side h3{margin:0;padding:14px;font-size:13px;color:#8b98a5;text-transform:uppercase}\n.u{padding:11px 14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center}.u:hover,.u.a{background:#212b36}\n.dot{width:8px;height:8px;border-radius:50%;background:#1f9d55;display:inline-block;margin-right:8px}.b{background:#d93a4a;border-radius:10px;font-size:12px;padding:1px 7px}\n#main{display:flex;flex-direction:column;min-width:0;height:100dvh}\n#top{padding:12px 16px;border-bottom:1px solid #232e3a;display:flex;gap:8px;align-items:center}#top b{flex:1}\n#msgs{flex:1;overflow:auto;padding:14px 16px;display:flex;flex-direction:column;gap:8px}\n.m{max-width:75%;background:#1b232c;padding:8px 12px;border-radius:12px;word-break:break-word}.m.me{align-self:flex-end;background:#1d4f9f}\n.m small{display:block;color:#8b98a5;font-size:11px;margin-bottom:2px}\n#send{display:flex;gap:8px;padding:12px;border-top:1px solid #232e3a}\n#menu{display:none;background:#2a3541}\n#call{display:none;position:fixed;inset:0;background:#000b;align-items:center;justify-content:center;z-index:9}\n#call div{background:#161d25;padding:28px;border-radius:16px;text-align:center;display:grid;gap:14px;min-width:260px}\n#call .row{display:flex;gap:10px;justify-content:center}\n@media(max-width:700px){#app{grid-template-columns:1fr}#side{position:fixed;inset:0;z-index:5;display:none}#side.open{display:flex}#menu{display:block}}\n</style></head><body>\n<div id=\"gate\"><form id=\"f\">\n<h2>💬 Sohbete giriş</h2>\n<input id=\"sp\" type=\"password\" placeholder=\"Site şifresi\" autocomplete=\"off\" required>\n<input id=\"un\" placeholder=\"Kullanıcı adı\" autocomplete=\"username\" required>\n<input id=\"pw\" type=\"password\" placeholder=\"Kullanıcı şifren\" autocomplete=\"current-password\" required>\n<div class=\"hint\">İlk girişte seçtiğin kullanıcı adı ve şifre hesabın olur. Sonraki girişlerde aynısını yaz.</div>\n<div class=\"err\" id=\"err\"></div><button>Giriş yap</button></form></div>\n\n<div id=\"app\">\n<div id=\"side\"><h3>Sohbetler</h3><div class=\"u a\" data-k=\"*\"># Genel sohbet</div><h3>Çevrimiçi</h3><div id=\"ul\"></div></div>\n<div id=\"main\"><div id=\"top\"><button id=\"menu\" onclick=\"side.classList.toggle('open')\">☰</button><b id=\"title\"></b>\n<button class=\"ok\" id=\"cb\" style=\"display:none\">📞 Ara</button><button class=\"g\" id=\"rb\" style=\"display:none\">⚠ Şikayet</button></div>\n<div id=\"msgs\"></div>\n<form id=\"send\"><input id=\"tx\" maxlength=\"500\" placeholder=\"Mesaj yaz…\" autocomplete=\"off\"><button>Gönder</button></form></div></div>\n\n<div id=\"call\"><div><div id=\"cs\" style=\"font-size:18px\"></div><div class=\"row\"><button class=\"ok\" id=\"ac\">Cevapla</button><button class=\"g\" id=\"mu\">🎤 Sessiz</button><button class=\"r\" id=\"hu\">Kapat</button></div></div></div>\n<audio id=\"au\" autoplay></audio>\n\n<script src=\"/socket.io/socket.io.js\"></script>\n<script>\nconst $=s=>document.querySelector(s),side=$('#side');\nlet socket,me,users=[],cur='*',chats={'*':[]},unread={};\nlet token=localStorage.getItem('token');\nconst showGate=m=>{$('#gate').style.display='flex';$('#app').style.display='none';$('#err').textContent=m||''};\n\n$('#f').onsubmit=async e=>{e.preventDefault();\n const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sitePass:$('#sp').value,username:$('#un').value,password:$('#pw').value})});\n const d=await r.json(); if(!r.ok)return $('#err').textContent=d.error;\n token=d.token;localStorage.setItem('token',token);connect()};\n\nfunction connect(){\n if(socket)socket.disconnect();\n socket=io({auth:{token}});\n socket.on('connect_error',e=>{localStorage.removeItem('token');showGate(e.message==='auth'?'':e.message)});\n socket.on('init',d=>{me=d.me;users=d.users;chats['*']=d.history;$('#gate').style.display='none';$('#app').style.display='grid';render()});\n socket.on('users',u=>{users=u;renderUsers()});\n socket.on('msg',m=>{chats['*'].push(m);if(cur==='*')renderMsgs();else bump('*')});\n socket.on('dm',m=>{const p=m.from===me?m.to:m.from;(chats[p]=chats[p]||[]).push(m);if(cur===p)renderMsgs();else if(m.from!==me)bump(p)});\n socket.on('banned',()=>{localStorage.removeItem('token');alert('Bu siteden banlandınız.');location.reload()});\n socket.on('reported',()=>alert('Şikayetin adminlere iletildi.'));\n socket.on('call:offer',onOffer);socket.on('call:answer',onAnswer);socket.on('call:ice',onIce);\n socket.on('call:end',d=>{if(d.reason)alert(d.reason);if(!d.from||d.from===peer||d.reason)endCall(false)});\n socket.on('call:reject',()=>{alert('Arama reddedildi.');endCall(false)});\n}\nconst bump=k=>{unread[k]=(unread[k]||0)+1;renderUsers()};\nfunction render(){renderUsers();renderMsgs()}\nfunction renderUsers(){\n const ul=$('#ul');ul.innerHTML='';\n document.querySelector('[data-k=\"*\"]').className='u'+(cur==='*'?' a':'');\n document.querySelector('[data-k=\"*\"]').onclick=()=>open('*');\n users.filter(n=>n!==me).forEach(n=>{const d=document.createElement('div');d.className='u'+(cur===n?' a':'');\n  const s=document.createElement('span');s.innerHTML='<i class=\"dot\"></i>';s.append(n);d.append(s);\n  if(unread[n]){const b=document.createElement('span');b.className='b';b.textContent=unread[n];d.append(b)}\n  d.onclick=()=>open(n);ul.append(d)});\n if(unread['*']&&cur!=='*'){const g=document.querySelector('[data-k=\"*\"]');g.textContent='# Genel sohbet ('+unread['*']+')'}else document.querySelector('[data-k=\"*\"]').textContent='# Genel sohbet';\n}\nfunction open(k){cur=k;unread[k]=0;side.classList.remove('open');render();\n $('#title').textContent=k==='*'?'# Genel sohbet':k;$('#cb').style.display=$('#rb').style.display=k==='*'?'none':'';}\nfunction renderMsgs(){\n const box=$('#msgs');box.innerHTML='';\n (chats[cur]||[]).forEach(m=>{const d=document.createElement('div');d.className='m'+(m.from===me?' me':'');\n  const s=document.createElement('small');s.textContent=m.from+' · '+new Date(m.t).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});\n  const t=document.createElement('div');t.textContent=m.text;d.append(s,t);box.append(d)});\n box.scrollTop=box.scrollHeight;$('#title').textContent=cur==='*'?'# Genel sohbet':cur;\n}\n$('#send').onsubmit=e=>{e.preventDefault();const t=$('#tx').value.trim();if(!t)return;socket.emit('msg',{to:cur==='*'?null:cur,text:t});$('#tx').value=''};\n$('#rb').onclick=()=>{const r=prompt(cur+' kullanıcısını şikayet et. Sebep:');if(r!==null)socket.emit('report',{target:cur,reason:r})};\n$('#cb').onclick=()=>startCall(cur);\n\n// ---- Sesli arama (WebRTC) ----\nlet pc,stream,peer=null,offer=null,pend=[];\nconst ui=(t,acc)=>{$('#call').style.display='flex';$('#cs').textContent=t;$('#ac').style.display=acc?'':'none';$('#mu').style.display=acc?'none':''};\nfunction mkPC(){\n pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});\n pc.onicecandidate=e=>e.candidate&&socket.emit('call:ice',{to:peer,candidate:e.candidate});\n pc.ontrack=e=>{$('#au').srcObject=e.streams[0];$('#au').play().catch(()=>{})};\n pc.onconnectionstatechange=()=>{if(pc&&pc.connectionState==='connected')ui('🔊 '+peer+' ile görüşülüyor');\n  if(pc&&['failed','closed'].includes(pc.connectionState))endCall(false)};\n}\nasync function mic(){stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>pc.addTrack(t,stream))}\nasync function startCall(to){\n if(pc)return alert('Zaten bir aramadasın.');peer=to;mkPC();\n try{await mic()}catch{peer=null;pc.close();pc=null;return alert('Mikrofon izni gerekli (site HTTPS olmalı).')}\n const o=await pc.createOffer();await pc.setLocalDescription(o);\n socket.emit('call:offer',{to,sdp:pc.localDescription});ui(to+' aranıyor…');\n}\nfunction onOffer({from,sdp}){\n if(pc||offer)return socket.emit('call:reject',{to:from});\n offer={from,sdp};peer=from;ui('📞 '+from+' seni arıyor',true);\n}\n$('#ac').onclick=async()=>{\n mkPC();\n try{await mic()}catch{socket.emit('call:reject',{to:peer});offer=null;return endCall(false)}\n await pc.setRemoteDescription(offer.sdp);offer=null;\n for(const c of pend)await pc.addIceCandidate(c).catch(()=>{});pend=[];\n const a=await pc.createAnswer();await pc.setLocalDescription(a);\n socket.emit('call:answer',{to:peer,sdp:pc.localDescription});ui('Bağlanıyor…');\n};\nasync function onAnswer({sdp}){if(!pc)return;await pc.setRemoteDescription(sdp);for(const c of pend)await pc.addIceCandidate(c).catch(()=>{});pend=[]}\nasync function onIce({from,candidate}){if(from!==peer)return;if(pc&&pc.remoteDescription)await pc.addIceCandidate(candidate).catch(()=>{});else pend.push(candidate)}\nfunction endCall(notify){\n if(notify&&peer)socket.emit(offer?'call:reject':'call:end',{to:peer});\n if(pc)pc.close();pc=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;\n peer=null;offer=null;pend=[];$('#au').srcObject=null;$('#call').style.display='none';\n}\n$('#hu').onclick=()=>endCall(true);\n$('#mu').onclick=()=>{if(!stream)return;const t=stream.getAudioTracks()[0];t.enabled=!t.enabled;$('#mu').textContent=t.enabled?'🎤 Sessiz':'🔇 Sesi aç'};\n\nif(token)connect();\n</script></body></html>\n";
const ADMIN_HTML = "<!DOCTYPE html>\n<html lang=\"tr\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Admin Paneli</title>\n<style>\n*{box-sizing:border-box}body{margin:0;font:15px system-ui,sans-serif;background:#0f1419;color:#e7e9ea;padding:20px}\ninput,button{font:inherit}input{background:#1b232c;border:1px solid #2f3b47;color:inherit;border-radius:8px;padding:10px 12px}\nbutton{background:#2f7df6;color:#fff;border:0;border-radius:8px;padding:7px 12px;cursor:pointer}button.r{background:#d93a4a}button.g{background:#2a3541}\n.card{background:#161d25;border-radius:12px;padding:16px;margin-bottom:16px}h2{margin:0 0 12px;font-size:17px}\n.row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid #232e3a;flex-wrap:wrap}\n.row:first-of-type{border-top:0}small{color:#8b98a5}.tag{font-size:12px;padding:2px 8px;border-radius:10px;background:#2a3541;margin-left:6px}.on{background:#1f9d55}.bn{background:#d93a4a}\n#login{max-width:340px;margin:12vh auto;display:grid;gap:12px}.err{color:#ff6b7a}\n</style></head><body>\n<div id=\"login\" class=\"card\"><h2>🔒 Admin girişi</h2><input id=\"pw\" type=\"password\" placeholder=\"Admin şifresi\"><div class=\"err\" id=\"err\"></div><button id=\"go\">Giriş</button></div>\n<div id=\"panel\" style=\"display:none\">\n<div class=\"card\"><h2>⚠ Şikayetler</h2><div id=\"reps\"></div></div>\n<div class=\"card\"><h2>👥 Tüm kullanıcılar</h2><div id=\"us\"></div></div></div>\n<script>\nconst $=s=>document.querySelector(s);let T=sessionStorage.getItem('at'),timer;\nasync function api(p,b){const r=await fetch(p,{method:b?'POST':'GET',headers:{'Content-Type':'application/json','x-admin-token':T||''},body:b?JSON.stringify(b):undefined});\n if(r.status===401&&p!=='/api/admin/login'){sessionStorage.removeItem('at');location.reload()}return r.json()}\n$('#go').onclick=async()=>{const d=await api('/api/admin/login',{password:$('#pw').value});if(d.error)return $('#err').textContent=d.error;T=d.token;sessionStorage.setItem('at',T);start()};\n$('#pw').onkeydown=e=>e.key==='Enter'&&$('#go').click();\nconst el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};\nconst fmt=t=>new Date(t).toLocaleString('tr');\nfunction btn(txt,cls,fn){const b=el('button',cls,txt);b.onclick=async()=>{await fn();load()};return b}\nasync function load(){\n const d=await api('/api/admin/data');if(!d.users)return;\n const reps=$('#reps');reps.innerHTML='';\n const open=d.reports.filter(r=>r.status==='open');\n if(!d.reports.length)reps.append(el('small','','Şikayet yok.'));\n d.reports.forEach(r=>{const row=el('div','row'),L=el('div');\n  const h=el('div');h.append(el('b','',r.target),el('span','tag',r.status==='open'?'açık':r.status==='banned'?'banlandı':'reddedildi'));\n  L.append(h,el('div','','Sebep: '+r.reason),el('small','','Şikayet eden: '+r.reporter+' · '+fmt(r.t)));\n  if(r.context&&r.context.length)L.append(el('div','','Son mesajları: '+r.context.join(' | ')));\n  row.append(L);const A=el('div');\n  if(r.status==='open'){A.append(btn('Banla','r',()=>{if(confirm(r.target+' banlansın mı?'))return api('/api/admin/ban',{username:r.target})}),document.createTextNode(' '),btn('Yoksay','g',()=>api('/api/admin/dismiss',{id:r.id})))}\n  row.append(A);reps.append(row)});\n const us=$('#us');us.innerHTML='';\n d.users.sort((a,b)=>b.online-a.online||a.name.localeCompare(b.name,'tr')).forEach(u=>{const row=el('div','row'),L=el('div');\n  L.append(el('b','',u.name));if(u.online)L.append(el('span','tag on','çevrimiçi'));if(u.banned)L.append(el('span','tag bn','banlı'));\n  L.append(el('div'),el('small','','Kayıt: '+fmt(u.created)));row.append(L);\n  row.append(u.banned?btn('Banı kaldır','g',()=>api('/api/admin/unban',{username:u.name})):btn('Banla','r',()=>{if(confirm(u.name+' banlansın mı?'))return api('/api/admin/ban',{username:u.name})}));\n  us.append(row)});\n}\nfunction start(){$('#login').style.display='none';$('#panel').style.display='block';load();timer=setInterval(load,3000)}\nif(T)start();\n</script></body></html>\n";

const express = require('express'), http = require('http'), crypto = require('crypto');
const fs = require('fs'), path = require('path');
const { Server } = require('socket.io');

const SITE_PASS = process.env.SITE_PASSWORD || '5050';
const norm = s => String(s || '').trim().toLocaleUpperCase('tr');
const ADMIN_PASS = norm(process.env.ADMIN_PASSWORD || 'SAMET KARATAŞ');
const FILE = path.join(__dirname, 'data.json');

let db = { users: {}, bans: { users: {}, ips: {} }, reports: [] };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
const save = () => fs.writeFile(FILE, JSON.stringify(db), () => {});

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.json({ limit: '10kb' }));
app.get('/', (_, res) => res.type('html').send(INDEX_HTML));
app.get('/admin', (_, res) => res.type('html').send(ADMIN_HTML));

const getIp = r => String((r.headers['x-forwarded-for'] || r.socket.remoteAddress || '')).split(',')[0].trim();
const hash = (p, salt) => crypto.scryptSync(String(p), salt, 32).toString('hex');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const isBanned = (key, ip) => !!(db.bans.users[key] || db.bans.ips[ip]);

const sessions = new Map(), adminTokens = new Set(), tries = new Map();
function rate(ip) {
  const now = Date.now(), r = tries.get(ip) || { n: 0, t: now };
  if (now - r.t > 600000) { r.n = 0; r.t = now; }
  r.n++; tries.set(ip, r);
  return r.n <= 30;
}

app.post('/api/login', (req, res) => {
  const ip = getIp(req);
  if (!rate(ip)) return res.status(429).json({ error: 'Çok fazla deneme. Biraz bekleyin.' });
  const { sitePass, username, password } = req.body || {};
  if (String(sitePass) !== SITE_PASS) return res.status(401).json({ error: 'Site şifresi yanlış.' });
  const name = String(username || '').trim();
  if (!/^[\p{L}\p{N}_.-]{2,20}$/u.test(name)) return res.status(400).json({ error: 'Kullanıcı adı 2-20 karakter olmalı (harf, rakam, _ . -).' });
  if (String(password || '').length < 4) return res.status(400).json({ error: 'Şifre en az 4 karakter olmalı.' });
  const key = name.toLocaleLowerCase('tr');
  if (isBanned(key, ip)) return res.status(403).json({ error: 'Bu siteden banlandınız.' });
  let u = db.users[key];
  if (!u) {
    const salt = crypto.randomBytes(16).toString('hex');
    u = db.users[key] = { name, salt, hash: hash(password, salt), created: Date.now() };
  } else if (!same(hash(password, u.salt), u.hash)) {
    return res.status(401).json({ error: 'Kullanıcı şifresi yanlış (bu kullanıcı adı daha önce alınmış).' });
  }
  u.ip = ip; save();
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, key);
  res.json({ token, name: u.name });
});

// ---- Admin ----
app.post('/api/admin/login', (req, res) => {
  if (!rate(getIp(req))) return res.status(429).json({ error: 'Çok fazla deneme.' });
  const given = norm(req.body && req.body.password);
  if (!same(given, ADMIN_PASS)) return res.status(401).json({ error: 'Admin şifresi yanlış.' });
  const t = crypto.randomBytes(24).toString('hex'); adminTokens.add(t); res.json({ token: t });
});
const admin = (req, res, next) => adminTokens.has(req.headers['x-admin-token']) ? next() : res.status(401).json({ error: 'auth' });

app.get('/api/admin/data', admin, (_, res) => {
  const users = Object.entries(db.users).map(([k, u]) => ({
    name: u.name, created: u.created, online: online.has(k), banned: !!db.bans.users[k]
  }));
  res.json({ users, reports: [...db.reports].reverse() });
});
app.post('/api/admin/ban', admin, (req, res) => {
  const key = String(req.body.username || '').toLocaleLowerCase('tr'), u = db.users[key];
  if (!u) return res.status(404).json({ error: 'Kullanıcı yok' });
  db.bans.users[key] = Date.now();
  if (u.ip) db.bans.ips[u.ip] = key;
  db.reports.forEach(r => { if (r.target.toLocaleLowerCase('tr') === key && r.status === 'open') r.status = 'banned'; });
  for (const [t, k] of sessions) if (k === key) sessions.delete(t);
  io.in('u:' + key).emit('banned'); io.in('u:' + key).disconnectSockets(true);
  save(); res.json({ ok: true });
});
app.post('/api/admin/unban', admin, (req, res) => {
  const key = String(req.body.username || '').toLocaleLowerCase('tr');
  delete db.bans.users[key];
  for (const ip in db.bans.ips) if (db.bans.ips[ip] === key) delete db.bans.ips[ip];
  save(); res.json({ ok: true });
});
app.post('/api/admin/dismiss', admin, (req, res) => {
  const r = db.reports.find(x => x.id === req.body.id); if (r) r.status = 'dismissed';
  save(); res.json({ ok: true });
});

// ---- Chat ----
const online = new Map();            // key -> {name, n}
const history = [];                  // genel sohbet
const lastMsg = new Map();
const list = () => [...online.values()].map(o => o.name).sort((a, b) => a.localeCompare(b, 'tr'));
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

io.use((s, next) => {
  const key = sessions.get(s.handshake.auth && s.handshake.auth.token);
  const u = key && db.users[key];
  if (!u) return next(new Error('auth'));
  if (isBanned(key, getIp(s.handshake))) return next(new Error('Banlandınız'));
  s.key = key; s.uname = u.name; next();
});

io.on('connection', s => {
  const o = online.get(s.key) || { name: s.uname, n: 0 };
  o.n++; online.set(s.key, o);
  s.join('u:' + s.key);
  s.emit('init', { me: s.uname, users: list(), history });
  io.emit('users', list());

  s.on('msg', ({ to, text } = {}) => {
    text = clean(text, 500); if (!text) return;
    const now = Date.now(); if (now - (lastMsg.get(s.key) || 0) < 400) return; lastMsg.set(s.key, now);
    const m = { from: s.uname, text, t: now };
    if (!to) { history.push(m); if (history.length > 100) history.shift(); io.emit('msg', m); return; }
    const tk = String(to).toLocaleLowerCase('tr'); if (!online.has(tk)) return;
    m.to = online.get(tk).name;
    io.to('u:' + tk).to('u:' + s.key).emit('dm', m);
  });

  s.on('report', ({ target, reason } = {}) => {
    const tk = String(target || '').toLocaleLowerCase('tr'), t = db.users[tk];
    if (!t || tk === s.key) return;
    db.reports.push({
      id: crypto.randomBytes(6).toString('hex'), reporter: s.uname, target: t.name,
      reason: clean(reason, 300) || '(sebep yazılmadı)', t: Date.now(), status: 'open',
      context: history.filter(m => m.from === t.name).slice(-5).map(m => m.text)
    });
    save(); s.emit('reported');
  });

  // Sesli arama sinyalleşmesi (WebRTC)
  for (const ev of ['call:offer', 'call:answer', 'call:ice', 'call:end', 'call:reject']) {
    s.on(ev, (d = {}) => {
      const tk = String(d.to || '').toLocaleLowerCase('tr');
      if (!online.has(tk)) { if (ev === 'call:offer') s.emit('call:end', { from: d.to, reason: 'Kullanıcı çevrimdışı' }); return; }
      io.to('u:' + tk).emit(ev, { from: s.uname, sdp: d.sdp, candidate: d.candidate });
    });
  }

  s.on('disconnect', () => {
    if (--o.n <= 0) online.delete(s.key);
    io.emit('users', list());
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Sohbet sitesi: http://localhost:' + PORT + '  |  Admin: /admin'));
