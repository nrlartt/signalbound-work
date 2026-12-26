document.addEventListener('DOMContentLoaded',function(){
var logEl=document.getElementById('flightLog');
var filters=document.querySelectorAll('.filter');
function renderFlights(season){
var list=filterFlights(season);
logEl.innerHTML='';
if(list.length===0){logEl.textContent='No flights';return;}
list.forEach(function(f){
var div=document.createElement('div');
div.className='flight';
div.innerHTML='<strong>Flight #'+f.id+'</strong> <span class="badge">'+f.burst+' km</span><br>'+f.season+' - '+f.date;
logEl.appendChild(div);
});
}
filters.forEach(function(b){b.addEventListener('click',function(){
filters.forEach(function(x){x.classList.remove('active');});
b.classList.add('active');
renderFlights(b.getAttribute('data-season'));
});});
renderFlights('all');

var vel=document.getElementById('vel');var dur=document.getElementById('dur');var oz=document.getElementById('oz');
var velVal=document.getElementById('velVal');var durVal=document.getElementById('durVal');var ozVal=document.getElementById('ozVal');
var result=document.getElementById('calcResult');
function updateCalc(){
velVal.textContent=vel.value;durVal.textContent=dur.value;ozVal.textContent=oz.value;
var h=burstAltitude(parseFloat(vel.value),parseFloat(dur.value));
var p=pressure(h);
var st=depletionStatus(parseInt(oz.value,10));
result.textContent='Burst altitude: '+h.toFixed(2)+' km | Ambient pressure: '+p.toFixed(2)+' hPa | Status: '+st;
}
vel.addEventListener('input',updateCalc);dur.addEventListener('input',updateCalc);oz.addEventListener('input',updateCalc);
updateCalc();

var cl=document.getElementById('checklist');
checklistItems().forEach(function(item,i){
var li=document.createElement('li');
var cb=document.createElement('input');cb.type='checkbox';cb.id='cb'+i;
var lbl=document.createElement('label');lbl.setAttribute('for','cb'+i);lbl.textContent=item;
li.appendChild(cb);li.appendChild(lbl);cl.appendChild(li);
});
document.getElementById('resetChecklist').addEventListener('click',function(){
cl.querySelectorAll('input[type=checkbox]').forEach(function(c){c.checked=false;});
});
});
