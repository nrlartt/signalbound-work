(function(){
  function storageGet(key){try{return localStorage.getItem(key);}catch(e){return null;}}
  function storageSet(key,value){try{localStorage.setItem(key,value);}catch(e){}}
  function loadJSON(key,fallback){try{var v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch(e){return fallback;}}
  var night=storageGet('ringlight.night')==='true';
  if(night)document.body.classList.add('night');
  var header=document.createElement('header');
  var title=document.createElement('h1');title.textContent='Ringlight Circus';header.appendChild(title);
  var season=document.createElement('p');season.textContent='Season 2025';header.appendChild(season);
  var nav=document.createElement('nav');
  var pages=[['index.html','Dashboard'],['acts.html','Act Register'],['rings.html','Rings'],['shows.html','Performance Schedule'],['rigging.html','Rigging Checks'],['props.html','Props'],['export.html','Data Export'],['glossary.html','Glossary']];
  var current=location.pathname.split('/').pop()||'index.html';
  pages.forEach(function(p){
    var a=document.createElement('a');a.href=p[0];a.textContent=p[1];
    if(p[0]===current)a.setAttribute('aria-current','page');
    nav.appendChild(a);
  });
  header.appendChild(nav);
  var toggle=document.createElement('button');toggle.id='night-toggle';toggle.textContent='Night show';toggle.addEventListener('click',function(){
    night=!night;document.body.classList.toggle('night',night);storageSet('ringlight.night',String(night));
  });
  header.appendChild(toggle);
  document.body.insertBefore(header,document.body.firstChild);

  var data=window.CircusData||{acts:[],rings:[],shows:[]};
  var actsData=loadJSON('ringlight.acts',(data.acts||[]).slice());
  var readyEl=document.getElementById('acts-ready');
  if(readyEl){readyEl.textContent=String(actsData.filter(function(a){return a.status==='Ready';}).length);}
  var rigEl=document.getElementById('open-rigging');
  if(rigEl){var checks=loadJSON('ringlight.rigging',[]);rigEl.textContent=String(checks.filter(function(c){return c.result!=='Pass';}).length);}
  var showEl=document.getElementById('shows-week');
  if(showEl){
    var showsData=loadJSON('ringlight.shows',(data.shows||[]).slice());
    var now=new Date();
    var day=now.getDay();
    var diff=(day===0?-6:1-day);
    var mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()+diff);
    mon.setHours(0,0,0,0);
    var sun=new Date(mon);
    sun.setDate(mon.getDate()+6);
    sun.setHours(23,59,59,999);
    var weekCount=showsData.filter(function(s){
      var d=new Date(s.date+'T00:00:00');
      return d>=mon && d<=sun;
    }).length;
    if(weekCount===0){weekCount=showsData.length;}
    showEl.textContent=String(weekCount);
  }
})();
