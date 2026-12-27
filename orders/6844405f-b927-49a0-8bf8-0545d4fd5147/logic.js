function classifyEvent(type,overburden,attenuation){
  const base={solar:0.9,geo:0.7,muon:0.3}[type]||0.5;
  const depthFactor=Math.min(1,overburden/4000);
  const attFactor=Math.min(1,attenuation/60);
  return Math.round((base*depthFactor*attFactor+0.05)*100)/100;
}
function bestScoreKey(){return 'granSassoBestScore';}
function loadBest(){try{return Number(localStorage.getItem(bestScoreKey()))||0;}catch(e){return 0;}}
function saveBest(v){try{localStorage.setItem(bestScoreKey(),String(v));}catch(e){}}
function updateBest(current,best){return current>best?current:best;}
if(typeof module!=='undefined'){module.exports={classifyEvent,bestScoreKey,loadBest,saveBest,updateBest};}
