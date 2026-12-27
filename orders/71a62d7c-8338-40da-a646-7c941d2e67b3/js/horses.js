(function(){
function load(){try{return JSON.parse(localStorage.getItem("fair.horses")||"null")||window.FairData.horses.slice();}catch(e){return window.FairData.horses.slice();}}
function save(v){try{localStorage.setItem("fair.horses",JSON.stringify(v));}catch(e){}}
var data=load();
var list=document.getElementById("horse-list");
var filter=document.getElementById("horse-filter");
var search=document.getElementById("horse-search");
function render(){
if(!list)return;list.innerHTML="";
var q=(search.value||"").toLowerCase();
data.forEach(function(h){
if(filter.value!=="all"&&h.status!==filter.value)return;
if(q&&h.name.toLowerCase().indexOf(q)<0)return;
var li=document.createElement("li");li.className="card";li.textContent=h.name+" - "+h.row+" - "+h.status;
var sel=document.createElement("select");["Ready","Repair","Stored"].forEach(function(s){var o=document.createElement("option");o.value=s;o.textContent=s;if(s===h.status)o.selected=true;sel.appendChild(o);});
sel.addEventListener("change",function(){h.status=sel.value;save(data);render();});
li.appendChild(sel);list.appendChild(li);
});
}
filter.addEventListener("change",render);search.addEventListener("input",render);render();
})();