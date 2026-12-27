(function(){
function load(){try{return JSON.parse(localStorage.getItem("fair.weather")||"null")||[];}catch(e){return [];}}
function save(v){try{localStorage.setItem("fair.weather",JSON.stringify(v));}catch(e){}}
var data=load();
var form=document.getElementById("weather-form");
var msg=document.getElementById("weather-message");
var list=document.getElementById("weather-list");
function render(){if(!list)return;list.innerHTML="";data.forEach(function(e){var li=document.createElement("li");li.textContent=e.date+" - "+e.wind+" km/h - "+e.reason;if(e.wind>=35){var w=document.createElement("span");w.textContent=" Close the ride.";li.appendChild(w);}list.appendChild(li);});}
form.addEventListener("submit",function(ev){ev.preventDefault();var d=document.getElementById("weather-date").value;var w=Number(document.getElementById("wind").value);var r=document.getElementById("reason").value;if(!Number.isInteger(w)||w<0||w>120){msg.textContent="Enter 0 to 120 km/h.";return;}data.push({date:d,wind:w,reason:r});save(data);msg.textContent="Saved.";render();});
render();
})();