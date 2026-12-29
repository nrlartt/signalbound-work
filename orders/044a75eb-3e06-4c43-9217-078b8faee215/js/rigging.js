(function(){
  var data=window.CircusData||{acts:[]};
  function loadActs(){try{return JSON.parse(localStorage.getItem('ringlight.acts')||'null')||data.acts.slice();}catch(e){return data.acts.slice();}}
  function saveActs(v){try{localStorage.setItem('ringlight.acts',JSON.stringify(v));}catch(e){}}
  function loadChecks(){try{return JSON.parse(localStorage.getItem('ringlight.rigging')||'null')||[];}catch(e){return [];}}
  function saveChecks(v){try{localStorage.setItem('ringlight.rigging',JSON.stringify(v));}catch(e){}}
  var acts=loadActs();
  var checks=loadChecks();
  var form=document.getElementById('rigging-form');
  var status=document.getElementById('rigging-status');
  var list=document.getElementById('rigging-list');
  var actSel=document.getElementById('rigging-act');
  if(actSel){acts.forEach(function(a){var o=document.createElement('option');o.value=a.id;o.textContent=a.name;actSel.appendChild(o);});}
  function render(){
    if(!list)return;list.innerHTML='';
    checks.forEach(function(c){var li=document.createElement('li');li.className='card';li.textContent=c.act+' '+c.result+' '+c.date;list.appendChild(li);});
  }
  if(form)form.addEventListener('submit',function(e){
    e.preventDefault();
    var actId=Number(actSel.value);var result=document.getElementById('rigging-result').value;var date=document.getElementById('rigging-date').value;
    var act=acts.find(function(a){return a.id===actId;});
    checks.push({act:act?act.name:'',result:result,date:date});saveChecks(checks);
    if(result==='Fail'&&act){act.status='Resting';saveActs(acts);}
    status.textContent='Logged.';render();
  });
  render();
})();