document.addEventListener('DOMContentLoaded',function(){
  const canvas=document.getElementById('map');
  const ctx=canvas&&canvas.getContext?canvas.getContext('2d'):null;
  let state=createInitialState('normal');
  let dragging=false;
  const historyNotes=[
    'Li Bing directed the third-century BC Dujiangyan works to split the Min River without a dam. The fish-mouth levee divided flow into inner and outer channels.',
    'Feishayan served as a spillway that released excess water and silt during floods. Baopingkou narrowed the inner channel to control irrigation.',
    'Workers used bamboo cages filled with stones to shape and strengthen the levee. Seasonal dredging kept the inner channel open for farms.',
    'The system relied on natural topography rather than a massive reservoir. Local maintenance became an annual community duty.',
    'Dujiangyan still irrigates the Chengdu Plain after more than two millennia. Its design remains a model of adaptive water management.'
  ];
  function render(){
    const f=flowSplit(state);
    state.inner=f.inner;
    state.outer=f.outer;
    if(ctx&&canvas){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='#0b3b5a';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.strokeStyle='#94a3b8';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(80,120);ctx.lineTo(720,380);ctx.stroke();
      ctx.fillStyle='#f59e0b';ctx.fillRect(100+state.levee*5,180,18,90);
      ctx.fillStyle='#e2e8f0';ctx.font='16px sans-serif';
      ctx.fillText('Yuzui',90,100);ctx.fillText('Feishayan',520,250);ctx.fillText('Baopingkou',650,360);
    }
    document.getElementById('innerFlow').textContent=state.inner;
    document.getElementById('outerFlow').textContent=state.outer;
    document.getElementById('siltDepth').textContent=state.silt;
    document.getElementById('budget').textContent=state.budget;
    document.getElementById('score').textContent=state.score;
    document.getElementById('season').textContent=state.season;
    document.getElementById('status').textContent=state.status;
    document.getElementById('pauseBtn').textContent=state.paused?'Resume':'Pause';
    document.getElementById('history').textContent=historyNotes[state.season-1];
    const medals=loadMedals();
    document.getElementById('medals').innerHTML='<h2>Medals</h2>'+Object.keys(medals).map(function(k){return '<div>'+k+': '+medals[k]+'</div>';}).join('');
  }
  function tick(){
    if(state.paused)return;
    updateState(state);
    if(state.season<5 && state.score>0 && state.score%60===0){advanceSeason(state);}
    render();
  }
  setInterval(tick,900);
  document.getElementById('difficulty').addEventListener('change',function(e){state=createInitialState(e.target.value);render();});
  document.getElementById('pauseBtn').addEventListener('click',function(){state.paused=!state.paused;render();});
  document.getElementById('restartBtn').addEventListener('click',function(){state=createInitialState(state.difficulty);render();});
  document.getElementById('dredgeBtn').addEventListener('click',function(){dredge(state);render();});
  if(canvas){
    canvas.addEventListener('mousedown',function(e){dragging=true;updateLevee(e);});
    canvas.addEventListener('mousemove',function(e){if(dragging)updateLevee(e);});
    window.addEventListener('mouseup',function(){dragging=false;});
    canvas.addEventListener('touchstart',function(e){dragging=true;updateLevee(e.touches[0]);},{passive:true});
    canvas.addEventListener('touchmove',function(e){if(dragging)updateLevee(e.touches[0]);},{passive:true});
    window.addEventListener('touchend',function(){dragging=false;});
  }
  function updateLevee(e){
    if(!canvas)return;
    const rect=canvas.getBoundingClientRect();
    const width=rect.width||canvas.width||1;
    const x=(e.clientX-rect.left)*(canvas.width/width);
    state.levee=clamp(Math.round((x-100)/5),0,100);
    render();
  }
  window.addEventListener('keydown',function(e){
    if(e.key==='ArrowLeft'){state.levee=clamp(state.levee-5,0,100);render();}
    if(e.key==='ArrowRight'){state.levee=clamp(state.levee+5,0,100);render();}
    if(e.key===' '){state.paused=!state.paused;render();}
    if(e.key==='r'||e.key==='R'){state=createInitialState(state.difficulty);render();}
    if(e.key==='d'||e.key==='D'){dredge(state);render();}
  });
  setInterval(function(){if(state.season===5 && state.score>=80){saveMedal(state.difficulty,medalFor(state));render();}},1500);
  render();
});
