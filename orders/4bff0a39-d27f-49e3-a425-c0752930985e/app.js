document.addEventListener('DOMContentLoaded',function(){
const list=document.getElementById('station-list');
const empty=document.getElementById('empty-state');
function render(line){list.innerHTML='';const items=filterStations(line);if(items.length===0){empty.hidden=false;return;}empty.hidden=true;items.forEach(s=>{const li=document.createElement('li');li.innerHTML='<span>'+s.name+'</span><span class="pill '+(s.status==='ok'?'ok':'warn')+'">'+s.status.toUpperCase()+'</span>';list.appendChild(li);});}
render('all');
document.querySelectorAll('.filter-btn').forEach(btn=>{btn.addEventListener('click',function(){document.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');render(btn.dataset.line);});});
const dist=document.getElementById('dist');const pressure=document.getElementById('pressure');const switches=document.getElementById('switches');
function updateCalc(){const d=+dist.value;const p=+pressure.value;const sw=+switches.value;document.getElementById('dist-val').textContent=d;document.getElementById('pressure-val').textContent=p.toFixed(2);document.getElementById('switches-val').textContent=sw;const r=calcTransit(d,p,sw);document.getElementById('arrival').textContent=r.time;document.getElementById('drop').textContent=r.drop;}
dist.addEventListener('input',updateCalc);pressure.addEventListener('input',updateCalc);switches.addEventListener('input',updateCalc);updateCalc();
const reset=document.getElementById('reset-inspection');reset.addEventListener('click',function(){document.getElementById('insp-status').textContent='Checklist reset. Ready for inspection.';});
});