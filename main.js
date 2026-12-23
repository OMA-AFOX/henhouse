// Opt-in. Only the player's initials, score and pseudonymous device key are submitted.
function arcade(game){
 const daily=game==='before-or-after',host=document.createElement('div')
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 :host{position:fixed;bottom:max(12px,env(safe-area-inset-bottom));right:12px;z-index:9999;font:15px system-ui;color:#fff}button,input{font:600 15px system-ui;border:1px solid #ffffff33;border-radius:14px;background:#142237;color:white;padding:10px 13px;cursor:pointer}dialog{font:15px system-ui;background:#101c30;color:white;max-width:85vw;width:320px;border:1px solid #425670;border-radius:20px;padding:19px}dialog::backdrop{background:#050f20aa}h2{margin:6px 0 16px}#close{float:right}button[aria-pressed=true],#send{background:#a2f4de;color:#102235}input{width:54px;text-transform:uppercase}form{margin:14px 0}ol{padding:0;list-style:none;max-height:36vh;overflow:auto}li{padding:7px;border-bottom:1px solid #ffffff1a;font:16px monospace;white-space:pre}b{float:right}.you{color:#a2f4de}small{color:#bbcfdf;display:block;margin-top:6px}#open{box-shadow:0 3px 12px #0003}#open[hidden]{display:none}</style>
 <button id="open">🏆 Scores</button><dialog><button id="close" aria-label="Close">×</button><h2>High scores</h2><button id="a">${daily?'Today':'All time'}</button> <button id="b">${daily?'Best streak':'This week'}</button>
 <form hidden><p id="result"></p><input aria-label="Three initials" required pattern="[A-Za-z]{3}" maxlength="3" placeholder="FOX"> <button id="send">Post score</button><small>Your initials and score will be public.</small></form><p id="msg" role="status"></p><ol></ol><div id="mine"></div></dialog>`
 const q=s=>root.querySelector(s),dialog=q('dialog'),btn=q('#open'),form=q('form')
 let key=crypto.randomUUID(),period='',last,version=0
 try{key=localStorage.arcadeKey||key;localStorage.arcadeKey=key;q('input').value=localStorage.arcadeName||''}catch{}
 let ticket,preparing
 const day=()=>Math.floor(Date.now()/864e5)
 const url='https://afox-arcade-scores.afoxx.chatgpt.site/'+game
 async function begin(){
  if(preparing)return preparing
  btn.hidden=true;last=null;ticket=null;form.hidden=true;btn.textContent='🏆 Scores'
  preparing=(async()=>{
   try{
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,action:'begin'}),signal:AbortSignal.timeout(3500)})
    if(res.ok){ticket=await res.json();return ticket.seed}
   }catch{}
   return Math.floor(Math.random()*4294967296)
  })()
  const seed=await preparing;preparing=null;return seed
 }
 async function load(post=false){
  const id=++version
  q('#msg').textContent='Loading…';q('ol').replaceChildren();q('#mine').textContent=''
  q('#a').setAttribute('aria-pressed',!period);q('#b').setAttribute('aria-pressed',!!period)
  try{
   let initials=q('input').value.toUpperCase()
   const res=await fetch('https://afox-arcade-scores.afoxx.chatgpt.site/'+game+'?period='+period+'&day='+(last?.day||day()),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(post?{key,initials,action:'finish',id:ticket.id,moves:last.moves}:{key}),signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error(res.status)
   let {top,me}=await res.json()
   if(id!==version)return
   if(post){form.hidden=true;try{localStorage.arcadeName=initials}catch{}}
   q('#msg').textContent=top.length?(post?'Score saved.':''):'No scores yet.'
   let rank=0
   top.forEach((x,i)=>{if(!i||x.points!==top[i-1].points)rank=i+1
    const li=document.createElement('li'),b=document.createElement('b');li.textContent=String(rank).padStart(2,'0')+'   '+x.initials+(x.mine?'  You':'');b.textContent=x.points;li.append(b);if(x.mine)li.className='you';q('ol').append(li)})
   if(me)q('#mine').textContent='Your best · #'+me.rank+' · '+me.points
  }catch(e){if(id===version)q('#msg').textContent=e.message==='429'?'Try again in a minute.':['409','422'].includes(e.message)?'Could not verify this run, or already posted.':'Scores unavailable. You can still play.'}
 }
 btn.onclick=()=>{dialog.showModal();load()};q('#close').onclick=()=>dialog.close()
 q('#a').onclick=()=>{period='';load()};q('#b').onclick=()=>{period=daily?'streak':'week';load()}
 form.onsubmit=async e=>{e.preventDefault();q('#send').disabled=true;await load(true);q('#send').disabled=false}

 return {begin,hide(){btn.hidden=true;dialog.close()},show(){btn.hidden=false;form.hidden=true;btn.textContent='🏆 Scores'},async end(points,moves){
  if(preparing)await preparing
  last={moves:moves.slice()};form.hidden=!ticket;btn.hidden=false;btn.textContent=ticket?'🏆 Post '+points+' · Scores':'🏆 Scores';q('#result').textContent='Your score · '+points;period=''
 }}
}
function randomSource(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}

const board=arcade('henhouse');let random=Math.random,moves=[],ticks=0,acc=0,busy=false
async function ranked(){busy=true;board.hide();random=randomSource(await board.begin());moves=[];ticks=0;acc=0;busy=false}
// Henhouse: hold to creep, let go to freeze. The rules live here, the 3D world is in scene.js.
// Progress runs from 0 (the fence) to 1 (the hens), so every screen shape is equally hard.
import { makeScene } from './scene.js';
import * as sound from './sound.js';

const TUNE = {
  speed: 0.115, // progress per second at full creep
  accel: 9, // how quickly the fox starts and stops
  caughtSpeed: 0.3, // share of full speed that counts as moving
  warn: 0.6, // seconds of warning before the torch swings round
  night: 40, // seconds before dawn
  away: (level) => [Math.max(0.7, 1.7 - level * 0.12), Math.max(1.3, 3.2 - level * 0.2)],
  look: (level) => [0.9, Math.min(2.4, 1.5 + level * 0.1)],
};

const $ = (id) => document.getElementById(id);
const store = {
  get: () => { try { return Number(localStorage.getItem('henhouse-best')) || 0; } catch { return 0; } },
  set: (v) => { try { localStorage.setItem('henhouse-best', v); } catch { /* private mode */ } },
};
const between = ([a, b]) => a + random() * (b - a);

// mode: title, play, caught (a short scene), home (carrying a hen off), over
const s = { mode: 'title', hens: 0, best: store.get(), x: 0, v: 0, dawn: TUNE.night, night: TUNE.night, held: false, torch: 'away', timer: 1.5, beam: 0, bushes: [0.3, 0.62], since: 0, stride: 0, escape: 0, back: false };
$('best').textContent = s.best;

let world;
try { world = makeScene($('stage')); } catch (e) { console.error(e); $('text').textContent = 'This game needs 3D graphics, and this browser has them switched off.'; $('go').hidden = true; }
const resize = () => world?.resize(innerWidth, innerHeight);
addEventListener('resize', resize); resize();

function newYard() {
  Object.assign(s, { x: 0, v: 0, torch: 'away', timer: between(TUNE.away(s.hens)) + 0.4, dawn: TUNE.night, escape: 0, back: false, mode: 'play' });
  const count = s.hens < 3 ? 2 : 1;
  s.bushes = Array.from({ length: count }, (_, i) => ((i + 0.35 + random() * 0.4) / count) * 0.8 + 0.08);
}

async function start() {
  if(busy)return; sound.wake(); await ranked()
  sound.wake(); s.beam=0;s.hens = 0; s.held = false; $('hens').textContent = 0; $('panel').hidden = true; document.body.classList.add('playing'); newYard();
}

function over(title, text) {
  board.end(s.hens,moves);
  s.mode = 'caught'; s.since = 0; s.held = false;
  const record = s.hens > s.best;
  if (record) { s.best = s.hens; store.set(s.best); $('best').textContent = s.best; }
  $('title').textContent = title;
  $('text').textContent = `${text} ${s.hens === 1 ? 'You got away with 1 hen' : `You got away with ${s.hens} hens`}${record ? ', your best yet.' : '.'}`;
  $('go').textContent = 'Try again';
  setTimeout(() => { $('panel').hidden = false; document.body.classList.remove('playing'); $('go').focus({ preventScroll: true }); }, 1500);
}

const hidden = () => s.bushes.some((b) => Math.abs(b - s.x) < 0.045);

function step(dt) {
  s.since += dt;
  s.beam += ((s.torch === 'look' ? 1 : 0) - s.beam) * Math.min(1, dt * 13);
  if (s.mode === 'home') { // a little lap of honour before the next yard
    s.v = 1; s.escape -= dt * 5.5; s.torch = 'away';
    if (s.since > 1.5) { document.body.classList.add('fade'); } if (s.since > 1.85) { newYard(); s.cut = true; document.body.classList.remove('fade'); }
    return;
  }
  if (s.mode !== 'play') { s.v *= Math.max(0, 1 - dt * 12); return; }

  s.v += ((s.held ? 1 : 0) - s.v) * Math.min(1, dt * TUNE.accel);
  s.x += s.v * TUNE.speed * dt;
  s.stride += s.v * dt; if (s.stride > 0.19) { s.stride = 0; sound.step(s.x * 1.2 - 0.7); }
  s.dawn -= dt;
  $('dawn').style.transform = `scaleX(${Math.max(0, s.dawn / TUNE.night)})`;

  s.timer -= dt;
  if (s.timer <= 0) {
    if (s.torch === 'away') { s.torch = 'warn'; s.timer = TUNE.warn; sound.creak(); }
    else if (s.torch === 'warn') { s.torch = 'look'; s.timer = between(TUNE.look(s.hens)); sound.click(); }
    else { s.torch = 'away'; s.timer = between(TUNE.away(s.hens)); }
  }
  if (s.torch === 'look' && s.beam > 0.75 && s.v > TUNE.caughtSpeed && !hidden()) { sound.caught(); return over('Spotted!', 'He saw you move.'); }
  if (s.dawn <= 0) { sound.rooster(); return over('Dawn breaks', 'The rooster gave you away.'); }
  if (s.x >= 1) { s.hens += 1; $('hens').textContent = s.hens; s.mode = 'home'; s.since = 0; s.back = true; s.held = false; sound.cluck(); sound.win(); }
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  acc+=dt;while(acc>=1/30){if(s.mode==="play"&&Number(s.held)!==(moves.at(-1)?.[1]??0))moves.push([ticks,+s.held]);step(1/30);ticks++;acc-=1/30} world?.draw(s, dt); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- input: one button, however you like to press it ----------
const canvas = $('stage'), hold = (on) => { if (s.mode === 'play') s.held = on; };
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(true); });
addEventListener('pointerup', () => hold(false));
addEventListener('pointercancel', () => hold(false));
addEventListener('blur', () => hold(false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code === 'Space' && s.mode === 'play') { e.preventDefault(); hold(true); } });
addEventListener('keyup', (e) => { if (e.code === 'Space') hold(false); });
$('go').addEventListener('click', start);
$('sound').addEventListener('click', (e) => { sound.mute(!sound.isMuted()); e.currentTarget.textContent = sound.isMuted() ? 'Sound off' : 'Sound on'; e.currentTarget.blur(); });

window.__game = s; // handy for tuning from the console