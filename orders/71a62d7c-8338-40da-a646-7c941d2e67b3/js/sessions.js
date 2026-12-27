(function(){
function load(){try{return JSON.parse(localStorage.getItem("fair.sessions")||"null")||window.FairData.rides.slice();}catch(e){return window.FairData.rides.slice();}}
function save(v){try{localStorage.setItem("fair.sessions",JSON.stringify(v));}catch(e){}}
var data=load();
var form=document.getElementById("session-form");
var msg=document.getElementById("session-message");
var list=document.getElementById("session-list");
function readyCount(){var h=[];try{h=JSON.parse(localStorage.getItem("fair.horses")||"null")||window.FairData.horses;}catch(e){h=window.FairData.horses;}return h.filter(function(x){return x.status==="Ready";}).length;}
function render(){if(!list)return;list.innerHTML="";data.forEach(function(e){var li=document.createElement("li");li.textContent=e.date+" - "+e.riders+" riders - "+e.minutes+" min";list.appendChild(li);});}
form.addEventListener("submit",function(ev){ev.preventDefault();var d=document.getElementById("session-date").value;var r=Number(document.getElementById("riders").value);var m=Number(document.getElementById("minutes").value);if(!Number.isInteger(r)||r<1||r>40||!Number.isInteger(m)||m<2||m>20){msg.textContent="Invalid session values.";return;}if(readyCount()<4){msg.textContent="Not enough horses ready.";return;}data.push({id:Date.now(),date:d,riders:r,minutes:m});save(data);msg.textContent="Saved.";render();});
render();
})();