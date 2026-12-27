(function(){
function load(k,fallback){try{var v=JSON.parse(localStorage.getItem(k)||"null");return Array.isArray(v)?v:fallback;}catch(e){return fallback;}}
var filter=document.getElementById("export-filter");
var table=document.querySelector("#export-table tbody");
var fair=window.FairData||{rides:[]};
function rows(){
  var out=[];
  var lightRows=load("fair.lights",[{circuit:"Canopy",bulbs:2,date:"2025-01-01"}]);
  var weatherRows=load("fair.weather",[]);
  var sessionRows=load("fair.sessions",Array.isArray(fair.rides)?fair.rides.slice():[]);
  lightRows.forEach(function(e){
    if(!e){return;}
    out.push({type:"light",details:(e.circuit||"Circuit")+" "+(Number(e.bulbs)||0)+" bulbs out",date:e.date||""});
  });
  weatherRows.forEach(function(e){
    if(!e){return;}
    out.push({type:"weather",details:(Number(e.wind)||0)+" km/h "+(e.reason||""),date:e.date||""});
  });
  sessionRows.forEach(function(e){
    if(!e){return;}
    out.push({type:"session",details:(Number(e.riders)||0)+" riders "+(Number(e.minutes)||0)+" min",date:e.date||""});
  });
  return out;
}
function render(){
  if(!table){return;}
  table.innerHTML="";
  var selected=filter?filter.value:"all";
  var data=rows().filter(function(r){return selected==="all"||r.type===selected;});
  if(!data.length){
    var tr=document.createElement("tr");
    var td=document.createElement("td");
    td.setAttribute("colspan","3");
    td.textContent="No records for this filter.";
    tr.appendChild(td);
    table.appendChild(tr);
    return;
  }
  data.forEach(function(r){
    var tr=document.createElement("tr");
    [r.type,r.details,r.date].forEach(function(v){
      var td=document.createElement("td");
      td.textContent=v;
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });
}
if(filter){filter.addEventListener("change",render);}
render();
var exportBtn=document.getElementById("export-csv");
if(exportBtn){
  exportBtn.addEventListener("click",function(){
    var csv="type,details,date\n"+rows().map(function(r){
      var details=String(r.details).replace(/,/g,";").replace(/\n/g," ");
      return r.type+","+details+","+(r.date||"");
    }).join("\n");
    var blob=new Blob([csv],{type:"text/csv"});
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download="fair-carousel.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(a.href);},0);
  });
}
})();
