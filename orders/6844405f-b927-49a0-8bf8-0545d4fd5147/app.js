document.addEventListener('DOMContentLoaded',function(){
  const viz=document.getElementById('viz');
  const game=document.getElementById('game');
  const modeBtns=document.querySelectorAll('.mode-btn');
  modeBtns.forEach(function(b){b.addEventListener('click',function(){
    const m=b.getAttribute('data-mode');
    if(m==='viz'){viz.classList.remove('hidden');viz.hidden=false;game.classList.add('hidden');game.hidden=true;}
    else{viz.classList.add('hidden');viz.hidden=true;game.classList.remove('hidden');game.hidden=false;}
    modeBtns.forEach(function(x){x.classList.toggle('active',x===b);});
  });});
  // viz
  const svg=document.getElementById('dome');
  const over=document.getElementById('overburden');
  const att=document.getElementById('attenuation');
  const ov=document.getElementById('overburden-val');
  const av=document.getElementById('attenuation-val');
  const status=document.getElementById('viz-status');
  const pmts=[];
  for(let i=0;i<12;i++){let a=i/12*Math.PI*2;const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',200+150*Math.cos(a));c.setAttribute('cy',200+150*Math.sin(a));c.setAttribute('r','6');c.setAttribute('fill','#4aa3ff');svg.appendChild(c);pmts.push(c);}
  const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');ring.setAttribute('cx','200');ring.setAttribute('cy','200');ring.setAttribute('r','10');ring.setAttribute('fill','none');ring.setAttribute('stroke','#66ccff');ring.setAttribute('stroke-width','2');svg.appendChild(ring);
  over.addEventListener('input',function(){ov.textContent=over.value;});
  att.addEventListener('input',function(){av.textContent=att.value;});
  let audioCtx=null;
  function chime(){try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();let o=audioCtx.createOscillator();const g=audioCtx.createGain();o.connect(g);g.connect(audioCtx.destination);o.frequency.value=880;g.gain.value=0.05;o.start();o.stop(audioCtx.currentTime+0.15);}catch(e){}}
  document.getElementById('inject').addEventListener('click',function(){
    const t=document.getElementById('event-type').value;
    const o=Number(over.value);const a=Number(att.value);
    let score=classifyEvent(t,o,a);
    let r=10;let iv=setInterval(function(){r+=8;ring.setAttribute('r',r);if(r>160){clearInterval(iv);ring.setAttribute('r','10');}},40);
    pmts.forEach(function(p,i){setTimeout(function(){p.setAttribute('fill','#ffffff');setTimeout(function(){p.setAttribute('fill','#4aa3ff');},120);},i*30);});
    chime();
    status.textContent='Injected '+t+' event; coincidence score '+score;
  });
  document.getElementById('reset-viz').addEventListener('click',function(){ring.setAttribute('r','10');status.textContent='Reset.';});
  // game
  const arena=document.getElementById('arena');
  const timeEl=document.getElementById('time');
  const scoreEl=document.getElementById('score');
  const streakEl=document.getElementById('streak');
  const bestEl=document.getElementById('best');
  const gstatus=document.getElementById('game-status');
  let best=loadBest();bestEl.textContent=best;
  let running=false,timer=null,remaining=60,score=0,streak=0,spawnTimer=null;
  function spawn(){
    const el=document.createElement('div');el.className='particle';el.textContent=Math.random()<0.5?'MUON':'NU';
    el.style.left=Math.random()*90+'%';el.style.top='0px';arena.appendChild(el);
    let y=0;const iv=setInterval(function(){y+=4;el.style.top=y+'px';if(y>240){clearInterval(iv);if(el.parentNode)el.parentNode.removeChild(el);if(running&&el.textContent==='MUON'){streak=0;streakEl.textContent=streak;gstatus.textContent='Muon leaked!';}}},50);
    el.addEventListener('click',function(){
      if(!running)return;
      if(el.textContent==='MUON'){score+=10;streak+=1;gstatus.textContent='Vetoed muon!';}
      else{score=Math.max(0,score-5);streak=0;gstatus.textContent='False veto!';}
      scoreEl.textContent=score;streakEl.textContent=streak;
      clearInterval(iv);if(el.parentNode)el.parentNode.removeChild(el);
      best=updateBest(score,best);bestEl.textContent=best;saveBest(best);
    });
  }
  function start(){
    if(running)return;
    running=true;remaining=60;score=0;streak=0;scoreEl.textContent='0';streakEl.textContent='0';timeEl.textContent='60';gstatus.textContent='Go!';
    arena.innerHTML='';
    timer=setInterval(function(){remaining--;timeEl.textContent=remaining;if(remaining<=0){stop();}},1000);
    spawnTimer=setInterval(spawn,900);
  }
  function stop(){running=false;clearInterval(timer);clearInterval(spawnTimer);best=updateBest(score,best);bestEl.textContent=best;saveBest(best);gstatus.textContent='Time up! Score '+score;}
  document.getElementById('start-game').addEventListener('click',start);
  document.getElementById('restart-game').addEventListener('click',function(){stop();start();});
  document.addEventListener('keydown',function(e){
    if(!running)return;
    if(e.key==='a'||e.key==='A'){let p=arena.querySelector('.particle');if(p)p.click();}
    if(e.key==='d'||e.key==='D'){let ps=arena.querySelectorAll('.particle');if(ps.length>1)ps[1].click();}
  });
  document.getElementById('gate-left').addEventListener('click',function(){const p=arena.querySelector('.particle');if(p)p.click();});
  document.getElementById('gate-right').addEventListener('click',function(){const ps=arena.querySelectorAll('.particle');if(ps.length>1)ps[1].click();});
});
