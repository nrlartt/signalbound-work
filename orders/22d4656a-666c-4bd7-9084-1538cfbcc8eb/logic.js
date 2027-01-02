function formatTime(seconds){
  const safe=Math.max(0,Math.floor(seconds));
  const minutes=Math.floor(safe/60);
  const remainder=safe%60;
  return String(minutes).padStart(2,'0')+':'+String(remainder).padStart(2,'0');
}
function clampPages(value){
  const number=Number(value);
  if(!Number.isFinite(number)||number<0)return 0;
  return Math.floor(number);
}
function addSession(sessions,session){
  return [session].concat(sessions).slice(0,5);
}
function renderSessions(list,sessions){
  list.innerHTML='';
  sessions.forEach(function(session){
    const item=document.createElement('li');
    item.textContent=session.minutes+' min session - '+session.pages+' pages';
    list.appendChild(item);
  });
}
if(typeof module!=='undefined'){module.exports={formatTime,clampPages,addSession,renderSessions};}
