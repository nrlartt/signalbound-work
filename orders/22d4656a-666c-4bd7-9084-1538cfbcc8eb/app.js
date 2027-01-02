document.addEventListener('DOMContentLoaded',function(){
  const THEME_KEY='folio-pace-theme';
  const PAGES_KEY='folio-pace-pages';
  const SESSIONS_KEY='folio-pace-sessions';
  let presetMinutes=25;
  let remaining=25*60;
  let running=false;
  let timerId=null;
  let pages=0;
  let sessions=[];

  function loadState(){
    const theme=localStorage.getItem(THEME_KEY);
    if(theme==='dark')document.body.classList.add('dark');
    pages=clampPages(localStorage.getItem(PAGES_KEY));
    try{sessions=JSON.parse(localStorage.getItem(SESSIONS_KEY)||'[]');}catch(e){sessions=[];}
    if(!Array.isArray(sessions))sessions=[];
    sessions=sessions.slice(0,5);
  }

  function savePages(){localStorage.setItem(PAGES_KEY,String(pages));}
  function saveSessions(){localStorage.setItem(SESSIONS_KEY,JSON.stringify(sessions));}

  function setPreset(minutes){
    presetMinutes=minutes;
    remaining=minutes*60;
    running=false;
    if(timerId){clearInterval(timerId);timerId=null;}
    updateTimer();
    document.getElementById('toggle').textContent='Start';
  }

  function updateTimer(){
    document.getElementById('timer-status').textContent=formatTime(remaining);
  }

  function updatePages(){
    document.getElementById('pages-count').textContent=String(pages);
    savePages();
  }

  function updateSessions(){
    const list=document.getElementById('session-list');
    const empty=document.getElementById('empty-sessions');
    renderSessions(list,sessions);
    empty.hidden=sessions.length>0;
    saveSessions();
  }

  function completeSession(){
    sessions=addSession(sessions,{minutes:presetMinutes,pages:pages});
    updateSessions();
  }

  function tick(){
    if(remaining<=0){
      clearInterval(timerId);timerId=null;running=false;
      document.getElementById('toggle').textContent='Start';
      completeSession();
      return;
    }
    remaining-=1;
    updateTimer();
  }

  function toggle(){
    if(running){
      running=false;
      if(timerId){clearInterval(timerId);timerId=null;}
      document.getElementById('toggle').textContent='Start';
    }else{
      running=true;
      document.getElementById('toggle').textContent='Pause';
      timerId=setInterval(tick,1000);
    }
  }

  function reset(){
    if(timerId){clearInterval(timerId);timerId=null;}
    running=false;
    remaining=presetMinutes*60;
    updateTimer();
    document.getElementById('toggle').textContent='Start';
  }

  loadState();
  updateTimer();
  updatePages();
  updateSessions();

  document.getElementById('preset-15').addEventListener('click',function(){setPreset(15);});
  document.getElementById('preset-30').addEventListener('click',function(){setPreset(30);});
  document.getElementById('preset-45').addEventListener('click',function(){setPreset(45);});
  document.getElementById('toggle').addEventListener('click',toggle);
  document.getElementById('reset').addEventListener('click',reset);
  document.getElementById('theme').addEventListener('click',function(){
    document.body.classList.toggle('dark');
    localStorage.setItem(THEME_KEY,document.body.classList.contains('dark')?'dark':'light');
  });
  document.getElementById('page-inc').addEventListener('click',function(){pages+=1;updatePages();});
  document.getElementById('page-dec').addEventListener('click',function(){pages=clampPages(pages-1);updatePages();});

  document.addEventListener('keydown',function(event){
    if(event.code==='Space'){event.preventDefault();toggle();}
    if(event.key && event.key.toLowerCase()==='r'){reset();}
  });
});
