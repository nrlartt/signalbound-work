(function(){
  'use strict';
  var STORAGE_KEY='sporebed.harvests';
  function safeStorage(){
    try{return window.localStorage;}catch(e){return null;}
  }
  function loadHarvests(){
    var storage=safeStorage();
    if(!storage){return []}
    try{
      var raw=storage.getItem(STORAGE_KEY);
      if(!raw){return []}
      var parsed=JSON.parse(raw);
      return Array.isArray(parsed)?parsed:[];
    }catch(e){return []}
  }
  function saveHarvests(items){
    var storage=safeStorage();
    if(!storage){return false}
    try{storage.setItem(STORAGE_KEY,JSON.stringify(items));return true;}catch(e){return false;}
  }
  function parseNumber(value){
    var n=Number(value);
    return Number.isFinite(n)?n:NaN;
  }
  function setStatus(id,text){
    var el=document.getElementById(id);
    if(el){el.textContent=text;}
  }
  function renderHarvests(){
    var list=document.getElementById('harvest-log');
    var totalEl=document.getElementById('total-grams');
    if(!list||!totalEl){return;}
    var items=loadHarvests();
    items.sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
    list.innerHTML='';
    var total=0;
    items.forEach(function(item){
      total+=Number(item.weight)||0;
      var li=document.createElement('li');
      var span=document.createElement('span');
      span.textContent=item.name+' - '+item.weight+' g - '+item.humidity+'% - '+item.temperature+' C - '+item.date;
      var btn=document.createElement('button');
      btn.type='button';
      btn.className='delete-harvest';
      btn.dataset.id=item.id;
      btn.textContent='Delete';
      li.appendChild(span);
      li.appendChild(btn);
      list.appendChild(li);
    });
    totalEl.textContent=String(total);
  }
  function checkFruiting(){
    var h=parseNumber(document.getElementById('humidity').value);
    var t=parseNumber(document.getElementById('temperature').value);
    if(!Number.isFinite(h)||h<40||h>100){setStatus('fruiting-result','Enter 40 to 100 percent humidity.');return;}
    if(!Number.isFinite(t)||t<5||t>35){setStatus('fruiting-result','Enter 5 to 35 C.');return;}
    var humidityOk=h>=80&&h<=95;
    var tempOk=t>=15&&t<=21;
    if(humidityOk&&tempOk){setStatus('fruiting-result','Good fruiting');}
    else{
      var parts=[];
      if(!humidityOk){parts.push('humidity is outside 80-95%');}
      if(!tempOk){parts.push('temperature is outside 15-21 C');}
      setStatus('fruiting-result','Adjust conditions: '+parts.join(' and ')+'.');
    }
  }
  function estimateFlush(){
    var d=parseNumber(document.getElementById('days-since').value);
    if(!Number.isFinite(d)||d<0||d>30){setStatus('flush-result','Enter 0 to 30 days.');return;}
    var result=10-d;
    if(result<0){result=0;}
    if(result===0){setStatus('flush-result','Flush may be ready.');}
    else{setStatus('flush-result','Days until next flush: '+result);}
  }
  function saveHarvest(){
    var nameInput=document.getElementById('block-name');
    var weightInput=document.getElementById('weight-grams');
    var name=(nameInput.value||'').trim();
    if(name.length<2||name.length>40){setStatus('harvest-status','Enter a block name.');return;}
    var weight=parseNumber(weightInput.value);
    if(!Number.isFinite(weight)||weight<1||weight>5000){setStatus('harvest-status','Enter 1 to 5000 grams.');return;}
    var humidity=document.getElementById('humidity').value;
    var temperature=document.getElementById('temperature').value;
    var items=loadHarvests();
    items.push({id:String(Date.now())+'-'+Math.random().toString(36).slice(2),name:name,weight:weight,humidity:humidity,temperature:temperature,date:new Date().toISOString().slice(0,10)});
    if(!saveHarvests(items)){setStatus('harvest-status','Could not save harvest.');return;}
    nameInput.value='';
    weightInput.value='';
    setStatus('harvest-status','Harvest saved.');
    renderHarvests();
  }
  function deleteHarvest(id){
    var items=loadHarvests().filter(function(item){return item.id!==id;});
    if(!saveHarvests(items)){setStatus('harvest-status','Could not delete harvest.');return;}
    setStatus('harvest-status','Harvest deleted.');
    renderHarvests();
  }
  document.addEventListener('DOMContentLoaded',function(){
    var checkBtn=document.getElementById('check-fruiting');
    var flushBtn=document.getElementById('estimate-flush');
    var saveBtn=document.getElementById('save-harvest');
    var log=document.getElementById('harvest-log');
    if(checkBtn){checkBtn.addEventListener('click',checkFruiting);}
    if(flushBtn){flushBtn.addEventListener('click',estimateFlush);}
    if(saveBtn){saveBtn.addEventListener('click',saveHarvest);}
    if(log){
      log.addEventListener('click',function(e){
        var target=e.target;
        if(target&&target.classList&&target.classList.contains('delete-harvest')){
          deleteHarvest(target.dataset.id);
        }
      });
    }
    renderHarvests();
  });
})();