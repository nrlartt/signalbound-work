(function(){
  var data=window.CircusData||{rings:[],shows:[]};
  function loadShows(){try{return JSON.parse(localStorage.getItem('ringlight.shows')||'null')||data.shows.slice();}catch(e){return data.shows.slice();}}
  function loadAssign(){try{return JSON.parse(localStorage.getItem('ringlight.rings')||'null')||[];}catch(e){return [];}}
  function saveAssign(v){try{localStorage.setItem('ringlight.rings',JSON.stringify(v));}catch(e){}}
  var rings=data.rings.slice();
  var shows=loadShows();
  var assigns=loadAssign();
  var list=document.getElementById('ring-list');
  var form=document.getElementById('assign-form');
  var status=document.getElementById('assign-status');
  var showSel=document.getElementById('assign-show');
  var ringSel=document.getElementById('assign-ring');
  function fill(){
    if(showSel){showSel.innerHTML='';shows.forEach(function(s){var o=document.createElement('option');o.value=s.id;o.textContent=s.title;showSel.appendChild(o);});}
    if(ringSel){ringSel.innerHTML='';rings.forEach(function(r){var o=document.createElement('option');o.value=r.id;o.textContent=r.name;ringSel.appendChild(o);});}
  }
  function render(){
    if(!list)return;list.innerHTML='';
    rings.forEach(function(r){
      var li=document.createElement('li');li.className='card';li.textContent=r.name+' capacity '+r.capacity;list.appendChild(li);
    });
  }
  if(form)form.addEventListener('submit',function(e){
    e.preventDefault();
    var showId=Number(showSel.value);var ringId=Number(ringSel.value);var time=document.getElementById('assign-time').value;
    var conflict=assigns.some(function(a){return a.ringId===ringId&&a.time===time;});
    if(conflict){status.textContent='Ring is booked.';return;}
    assigns.push({showId:showId,ringId:ringId,time:time});saveAssign(assigns);status.textContent='Assigned.';
  });
  fill();render();
})();