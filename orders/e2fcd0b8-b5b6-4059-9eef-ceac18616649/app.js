document.addEventListener('DOMContentLoaded',function(){
  var list=document.getElementById('borehole-list');
  var empty=document.getElementById('directory-empty');
  var filterBtns=document.querySelectorAll('.filter-btn');

  function renderWells(sector){
    var wells=filterWells(sector);
    list.innerHTML='';
    if(wells.length===0){empty.hidden=false;return;}
    empty.hidden=true;
    wells.forEach(function(w){
      var li=document.createElement('li');
      li.className='borehole-item';
      li.innerHTML='<span>'+w.name+' - '+w.sector+'</span><span><span class="badge badge-pressure">'+w.pressure+'</span> <span class="badge badge-temp">'+w.temp+'</span></span>';
      list.appendChild(li);
    });
  }

  filterBtns.forEach(function(btn){
    btn.addEventListener('click',function(){
      filterBtns.forEach(function(b){b.classList.remove('active');});
      btn.classList.add('active');
      renderWells(btn.getAttribute('data-sector'));
    });
  });
  renderWells('all');

  var flow=document.getElementById('flow');
  var ts=document.getElementById('tsupply');
  var tr=document.getElementById('treturn');
  var flowVal=document.getElementById('flow-val');
  var tsVal=document.getElementById('tsupply-val');
  var trVal=document.getElementById('treturn-val');
  var powerEl=document.getElementById('power');
  var homesEl=document.getElementById('homes');

  function updateCalc(){
    flowVal.textContent=flow.value;
    tsVal.textContent=ts.value;
    trVal.textContent=tr.value;
    var p=calcPower(parseFloat(flow.value),parseFloat(ts.value),parseFloat(tr.value));
    powerEl.textContent=p.toFixed(2);
    homesEl.textContent=calcHomes(p);
  }
  flow.addEventListener('input',updateCalc);
  ts.addEventListener('input',updateCalc);
  tr.addEventListener('input',updateCalc);
  updateCalc();

  var checkboxes=document.querySelectorAll('.chk');
  var status=document.getElementById('dispatch-status');
  function updateStatus(){
    var done=0;
    checkboxes.forEach(function(c){if(c.checked)done++;});
    status.textContent=done+' of '+checkboxes.length+' complete';
  }
  checkboxes.forEach(function(c){c.addEventListener('change',updateStatus);});
  document.getElementById('reset-checklist').addEventListener('click',function(){
    checkboxes.forEach(function(c){c.checked=false;});
    updateStatus();
  });
  updateStatus();
});
