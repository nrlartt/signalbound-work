(function(){
function load(){try{return JSON.parse(localStorage.getItem("fair.lights")||"null")||[];}catch(e){return [];}}
function save(v){try{localStorage.setItem("fair.lights",JSON.stringify(v));}catch(e){}}
var data=load();
var form=document.getElementById("light-form");
var circuit=document.getElementById("circuit");
var msg=document.getElementById("light-message");
var list=document.getElementById("light-list");
window.FairData.lights.forEach(function(c){var o=document.createElement("option");o.value=c.id;o.textContent=c.name;circuit.appendChild(o);});
function render(){if(!list)return;list.innerHTML="";data.forEach(function(e){var li=document.createElement("li");li.textContent=e.circuit+" - "+e.bulbs+" bulbs out - "+e.date;if(e.bulbs>=5){var w=document.createElement("span");w.textContent=" Replace bulbs.";li.appendChild(w);}list.appendChild(li);});}
form.addEventListener("submit",function(ev){ev.preventDefault();var b=Number(document.getElementById("bulbs").value);var d=document.getElementById("light-date").value;if(!Number.isInteger(b)||b<0||b>40){msg.textContent="Enter 0 to 40 bulbs out.";return;}var c=window.FairData.lights.find(function(x){return String(x.id)===circuit.value;});data.push({circuit:c.name,bulbs:b,date:d});save(data);msg.textContent="Saved.";render();});
render();
})();