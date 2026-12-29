function createInitialState(difficulty){
  const budgets={easy:12,normal:8,hard:5};
  return {difficulty:difficulty||'normal',season:1,levee:50,silt:40,budget:budgets[difficulty||'normal']||8,paused:false,score:0,storm:0,inner:0,outer:0,medals:{},status:'Ready'};
}
function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
function flowSplit(state){
  const total=100+state.storm*25;
  const inner=Math.round(total*(state.levee/100)*(1-state.silt/100));
  const outer=total-inner;
  return {inner,outer,total};
}
function updateState(state){
  const f=flowSplit(state);
  state.inner=f.inner;state.outer=f.outer;
  const farmTarget=state.difficulty==='hard'?55:state.difficulty==='easy'?35:45;
  const floodLimit=state.difficulty==='hard'?70:state.difficulty==='easy'?95:85;
  if(state.inner>=farmTarget && state.outer<=floodLimit){state.score+=10;state.status='Farms watered, flood controlled.';}
  else if(state.outer>floodLimit){state.score=Math.max(0,state.score-5);state.status='Flood risk downstream.';}
  else {state.status='Farms need more water.';}
  return state;
}
function dredge(state){
  if(state.budget<=0){state.status='No maintenance budget left.';return state;}
  state.budget-=1;state.silt=clamp(state.silt-12,0,100);state.status='Silt dredged.';return state;
}
function advanceSeason(state){
  if(state.season>=5){state.status='All seasons complete.';return state;}
  state.season+=1;state.storm=state.season-1;state.budget+=state.difficulty==='easy'?4:state.difficulty==='hard'?2:3;state.silt=clamp(state.silt+8,0,100);state.status='New season begins.';return state;
}
function medalFor(state){
  if(state.score>=250)return 'Gold';if(state.score>=150)return 'Silver';if(state.score>=80)return 'Bronze';return 'None';
}
function saveMedal(difficulty,medal){
  let key='fishMouthMedals';
  let data={};try{data=JSON.parse(localStorage.getItem(key)||'{}');}catch(e){data={};}
  data[difficulty]=medal;localStorage.setItem(key,JSON.stringify(data));return data;
}
function loadMedals(){const key='fishMouthMedals';try{return JSON.parse(localStorage.getItem(key)||'{}');}catch(e){return {};}}
if(typeof module!=='undefined'){module.exports={createInitialState,clamp,flowSplit,updateState,dredge,advanceSeason,medalFor,saveMedal,loadMedals};}
