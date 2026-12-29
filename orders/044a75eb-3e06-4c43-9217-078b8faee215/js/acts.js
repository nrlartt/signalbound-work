(function(){
  var data=window.CircusData||{acts:[]};
  function load(){try{return JSON.parse(localStorage.getItem('ringlight.acts')||'null')||data.acts.slice();}catch(e){return data.acts.slice();}}
  function save(v){try{localStorage.setItem('ringlight.acts',JSON.stringify(v));}catch(e){}}
  var acts=load();
  var list=document.getElementById('act-list');
  var filter=document.getElementById('act-filter');
  var search=document.getElementById('act-search');
  function render(){
    if(!list)return;list.innerHTML='';
    var q=(search&&search.value||'').toLowerCase();
    var f=filter?filter.value:'all';
    acts.forEach(function(a){
      if(f!=='all'&&a.status!==f)return;
      if(q&&a.name.toLowerCase().indexOf(q)<0)return;
      var li=document.createElement('li');li.className='card';
      li.textContent=a.name+' - '+a.kind+' - '+a.status;
      var sel=document.createElement('select');
      ['Ready','Rehearsal','Resting'].forEach(function(s){var o=document.createElement('option');o.value=s;o.textContent=s;if(s===a.status)o.selected=true;sel.appendChild(o);});
      sel.addEventListener('change',function(){a.status=sel.value;save(acts);render();});
      li.appendChild(sel);list.appendChild(li);
    });
  }
  if(filter)filter.addEventListener('change',render);
  if(search)search.addEventListener('input',render);
  render();
})();