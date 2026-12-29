(function(){
  var data=window.CircusData||{rings:[],shows:[]};
  function loadActs(){try{return JSON.parse(localStorage.getItem('ringlight.acts')||'null')||data.acts.slice();}catch(e){return data.acts.slice();}}
  function loadShows(){try{return JSON.parse(localStorage.getItem('ringlight.shows')||'null')||data.shows.slice();}catch(e){return data.shows.slice();}}
  function saveShows(v){try{localStorage.setItem('ringlight.shows',JSON.stringify(v));}catch(e){}}
  var acts=loadActs();
  var shows=loadShows();
  var rings=data.rings.slice();
  var form=document.getElementById('book-form');
  var status=document.getElementById('book-status');
  var list=document.getElementById('show-list');
  var ringSel=document.getElementById('book-ring');
  if(ringSel){rings.forEach(function(r){var o=document.createElement('option');o.value=r.id;o.textContent=r.name;ringSel.appendChild(o);});}
  function render(){
    if(!list)return;list.innerHTML='';
    shows.forEach(function(s){var li=document.createElement('li');li.className='card';li.textContent=s.title+' '+s.date+' acts '+s.acts;list.appendChild(li);});
  }
  if(form)form.addEventListener('submit',function(e){
    e.preventDefault();
    var title=document.getElementById('book-title').value;
    var date=document.getElementById('book-date').value;
    var ring=Number(document.getElementById('book-ring').value);
    var count=Number(document.getElementById('book-acts').value);
    var ready=acts.filter(function(a){return a.status==='Ready';}).length;
    if(ready<count){status.textContent='Not enough acts ready.';return;}
    shows.push({id:Date.now(),title:title,date:date,ring:ring,acts:count});saveShows(shows);status.textContent='Booked.';render();
  });
  render();
})();