(function(){
const app={mode:'simulator',audio:null,osc:null,game:{running:false,timer:null,time:60,score:0,rover:17,markers:new Set(),flooded:new Set(),grid:35}};
function $(id){return document.getElementById(id);}
function storeGet(key){try{return localStorage.getItem(key);}catch(e){return null;}}
function storeSet(key,val){try{localStorage.setItem(key,val);}catch(e){}}
function setMode(mode){app.mode=mode;document.querySelectorAll('section').forEach(s=>s.classList.toggle('active',s.id===mode));document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));}
function updateSim(){
const rainEl=$('#rain'),frostEl=$('#frost'),windEl=$('#wind'),cloudEl=$('#cloud');
if(!rainEl||!frostEl||!windEl||!cloudEl)return;
const rain=+rainEl.value, frost=+frostEl.value, wind=+windEl.value, cloud=+cloudEl.value;
const water=Math.min(1,rain/100 + frost/250 - wind/180);
const film=$('#waterFilm'); if(film) film.style.opacity=water.toFixed(2);
const stars=$('#stars'); if(stars){stars.innerHTML='';
if(cloud<60){for(let i=0;i<18;i++){let c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',120+i*42);c.setAttribute('cy',40+(i%3)*18);c.setAttribute('r',1.5);stars.appendChild(c);}}}
const clouds=$('#clouds'); if(clouds){clouds.innerHTML='';
if(cloud>20){for(let i=0;i<6;i++){let r=document.createElementNS('http://www.w3.org/2000/svg','rect');r.setAttribute('x',80+i*120);r.setAttribute('y',30+(i%2)*20);r.setAttribute('width',90);r.setAttribute('height',24);r.setAttribute('rx',12);clouds.appendChild(r);}}}
let status=$('#simStatus'); if(status) status.textContent='Water film '+Math.round(water*100)+'%, wind '+wind+' km/h, cloud cover '+cloud+'%.';
}
function toggleAudio(){
try{
if(!app.audio){app.audio=new (window.AudioContext||window.webkitAudioContext)();}
if(app.osc){app.osc.stop();app.osc=null;let btn=$('#audioToggle'); if(btn) btn.textContent='Enable wind audio';return;}
app.osc=app.audio.createOscillator();const g=app.audio.createGain();g.gain.value=.02;const windEl=$('#wind'); app.osc.frequency.value=180+ +(windEl?windEl.value:18)*2;app.osc.connect(g);g.connect(app.audio.destination);app.osc.start();const btn=$('#audioToggle'); if(btn) btn.textContent='Disable wind audio';
}catch(e){const status=$('#simStatus'); if(status) status.textContent='Web Audio is unavailable in this browser.';}
}
function renderGame(){
const grid=$('#gameGrid'); if(!grid) return;
grid.innerHTML='';
for(let i=0;i<app.game.grid;i++){
const cell=document.createElement('div');cell.className='cell';
if(i===app.game.rover)cell.classList.add('rover');
if(app.game.flooded.has(i))cell.classList.add('flooded');
if(app.game.markers.has(i))cell.classList.add('marker');
cell.textContent=app.game.flooded.has(i)?'~':'';grid.appendChild(cell);
}
const score=$('#score'); if(score) score.textContent=app.game.score;
const time=$('#time'); if(time) time.textContent=app.game.time;
const high=$('#highScore'); if(high) high.textContent=storeGet('salarUyuniHighScore')||0;
}
function move(dx,dy){if(!app.game.running)return;const cols=7;const i=app.game.rover;let r=Math.floor(i/cols),c=i%cols;const nr=r+dy,nc=c+dx;if(nr<0||nr>=5||nc<0||nc>=cols)return;const ni=nr*cols+nc;if(app.game.flooded.has(ni))return;app.game.rover=ni;renderGame();}
function plant(){if(!app.game.running)return;if(app.game.flooded.has(app.game.rover))return;if(!app.game.markers.has(app.game.rover)){app.game.markers.add(app.game.rover);app.game.score+=10;renderGame();}}
function flood(){if(!app.game.running)return;const choices=[...Array(app.game.grid).keys()].filter(i=>i!==app.game.rover&&!app.game.markers.has(i));if(choices.length){app.game.flooded.add(choices[Math.floor(Math.random()*choices.length)]);}
if(app.game.flooded.has(app.game.rover)){app.game.running=false;clearInterval(app.game.timer);let s=$('#gameStatus'); if(s) s.textContent='Flooded! Final score '+app.game.score+'.';saveScore();}}
function saveScore(){const best=+ (storeGet('salarUyuniHighScore')||0);if(app.game.score>best)storeSet('salarUyuniHighScore',String(app.game.score));renderGame();}
function startGame(){app.game.running=true;app.game.time=60;app.game.score=0;app.game.rover=17;app.game.markers.clear();app.game.flooded.clear();clearInterval(app.game.timer);app.game.timer=setInterval(()=>{app.game.time--;if(app.game.time<=0){app.game.time=0;app.game.running=false;clearInterval(app.game.timer);let s=$('#gameStatus'); if(s) s.textContent='Time up! Final score '+app.game.score+'.';saveScore();}else{if(Math.random()<.35)flood();let s=$('#gameStatus'); if(s) s.textContent='Plant markers before the film floods your hexagon.';}renderGame();},1000);renderGame();const s=$('#gameStatus'); if(s) s.textContent='Plant markers before the film floods your hexagon.';}
function restartGame(){clearInterval(app.game.timer);startGame();}
function bind(id,event,fn){const el=$(id); if(el) el.addEventListener(event,fn);}
function init(){
setMode('simulator');
['rain','frost','wind','cloud'].forEach(id=>bind(id,'input',updateSim));
bind('audioToggle','click',toggleAudio);
bind('resetSim','click',()=>{const r=$('#rain'),f=$('#frost'),w=$('#wind'),c=$('#cloud'); if(r)r.value=35; if(f)f.value=40; if(w)w.value=18; if(c)c.value=45; updateSim();});
bind('modeSimulator','click',()=>setMode('simulator'));
bind('modeGame','click',()=>setMode('game'));
bind('startGame','click',startGame);
bind('restartGame','click',restartGame);
bind('up','click',()=>move(0,-1));
bind('down','click',()=>move(0,1));
bind('left','click',()=>move(-1,0));
bind('right','click',()=>move(1,0));
bind('plant','click',plant);
document.addEventListener('keydown',e=>{if(app.mode!=='game')return;const k=e.key;if(k==='ArrowUp'||k==='w'||k==='W'){e.preventDefault();move(0,-1);}if(k==='ArrowDown'||k==='s'||k==='S'){e.preventDefault();move(0,1);}if(k==='ArrowLeft'||k==='a'||k==='A'){e.preventDefault();move(-1,0);}if(k==='ArrowRight'||k==='d'||k==='D'){e.preventDefault();move(1,0);}if(k===' '||k==='Spacebar'){e.preventDefault();plant();}});
renderGame();updateSim();
}
window.SalarUyuniApp={init,setMode,simulator:{update:updateSim,toggleAudio},game:{start:startGame,restart:restartGame,move,plant}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
