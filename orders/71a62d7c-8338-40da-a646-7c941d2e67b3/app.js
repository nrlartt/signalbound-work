(function(){
function safeGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function safeSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function loadArray(key,fallback){try{var v=JSON.parse(localStorage.getItem(key)||"null");return Array.isArray(v)?v:fallback;}catch(e){return fallback;}}
var pages=["index.html","horses.html","lights.html","sessions.html","weather.html","repairs.html","export.html","glossary.html"];
var names={"index.html":"Dashboard","horses.html":"Horses","lights.html":"Lights","sessions.html":"Sessions","weather.html":"Weather","repairs.html":"Repairs","export.html":"Export","glossary.html":"Glossary"};
var current=(location.pathname.split("/").pop()||"index.html");
var header=document.createElement("header");
header.className="site-header";
var title=document.createElement("p");
title.className="site-title";
title.textContent="Merrivale Carousel Fairground · Summer Season";
var nav=document.createElement("nav");
nav.setAttribute("aria-label","Main navigation");
var ul=document.createElement("ul");
ul.className="nav-list";
pages.forEach(function(p){var li=document.createElement("li");var a=document.createElement("a");a.href=p;a.textContent=names[p];a.className="nav-link";if(p===current){a.setAttribute("aria-current","page");}li.appendChild(a);ul.appendChild(li);});
nav.appendChild(ul);
var btn=document.createElement("button");
btn.id="night-toggle";
btn.type="button";
btn.className="night-toggle";
btn.textContent="Night lights";
btn.addEventListener("click",function(){var on=document.body.classList.toggle("night");safeSet("fair.night",on?"1":"0");btn.setAttribute("aria-pressed",on?"true":"false");});
header.appendChild(title);
header.appendChild(nav);
header.appendChild(btn);
document.body.insertBefore(header,document.body.firstChild);
var nightOn=safeGet("fair.night")==="1";
if(nightOn){document.body.classList.add("night");}
btn.setAttribute("aria-pressed",nightOn?"true":"false");

function renderDashboard(){
  var rc=document.getElementById("ready-count");
  var orc=document.getElementById("open-repairs");
  var rw=document.getElementById("rides-week");
  var svgWrap=document.getElementById("carousel-svg");
  if(!rc&&!orc&&!rw&&!svgWrap){return;}
  var fair=window.FairData||{horses:[],lights:[],rides:[]};
  var horses=loadArray("fair.horses",Array.isArray(fair.horses)?fair.horses.slice():[]);
  var repairs=loadArray("fair.repairs",[]);
  var sessions=loadArray("fair.sessions",Array.isArray(fair.rides)?fair.rides.slice():[]);
  var ready=horses.filter(function(h){return h&&h.status==="Ready";}).length;
  var openRepairs=repairs.filter(function(r){return r&&!r.done;}).length;
  var now=new Date();
  var weekAgo=new Date(now.getFullYear(),now.getMonth(),now.getDate()-7);
  var ridesWeek=sessions.filter(function(s){
    if(!s||!s.date){return false;}
    var d=new Date(s.date+"T00:00:00");
    if(isNaN(d.getTime())){return false;}
    return d>=weekAgo && d<=new Date(now.getFullYear(),now.getMonth(),now.getDate(),23,59,59,999);
  }).length;
  if(rc){rc.textContent="Horses ready: "+ready;}
  if(orc){orc.textContent="Open repairs: "+openRepairs;}
  if(rw){rw.textContent="Rides this week: "+ridesWeek;}
  if(svgWrap && !svgWrap.querySelector("svg")){
    var all=horses.length?horses:(Array.isArray(fair.horses)?fair.horses:[]);
    var ns="http://www.w3.org/2000/svg";
    var svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 420 280");
    svg.setAttribute("width","100%");
    svg.setAttribute("role","img");
    svg.setAttribute("aria-label","Carousel with horses on poles");
    var bg=document.createElementNS(ns,"rect");
    bg.setAttribute("x","0");bg.setAttribute("y","0");bg.setAttribute("width","420");bg.setAttribute("height","280");bg.setAttribute("fill","#DBEAFE");bg.setAttribute("rx","12");
    svg.appendChild(bg);
    var base=document.createElementNS(ns,"ellipse");
    base.setAttribute("cx","210");base.setAttribute("cy","235");base.setAttribute("rx","175");base.setAttribute("ry","28");base.setAttribute("fill","#CA8A04");base.setAttribute("stroke","#92400E");
    svg.appendChild(base);
    var pole=document.createElementNS(ns,"rect");
    pole.setAttribute("x","204");pole.setAttribute("y","55");pole.setAttribute("width","12");pole.setAttribute("height","180");pole.setAttribute("fill","#F8FAFC");pole.setAttribute("stroke","#0F172A");
    svg.appendChild(pole);
    var canopy=document.createElementNS(ns,"polygon");
    canopy.setAttribute("points","210,15 45,90 375,90");canopy.setAttribute("fill","#DC2626");canopy.setAttribute("stroke","#CA8A04");canopy.setAttribute("stroke-width","3");
    svg.appendChild(canopy);
    var trim=document.createElementNS(ns,"line");
    trim.setAttribute("x1","45");trim.setAttribute("y1","90");trim.setAttribute("x2","375");trim.setAttribute("y2","90");trim.setAttribute("stroke","#CA8A04");trim.setAttribute("stroke-width","4");
    svg.appendChild(trim);
    var top=document.createElementNS(ns,"circle");
    top.setAttribute("cx","210");top.setAttribute("cy","30");top.setAttribute("r","10");top.setAttribute("fill","#CA8A04");top.setAttribute("stroke","#0F172A");
    svg.appendChild(top);
    var positions=[{x:75,y:130},{x:125,y:165},{x:175,y:130},{x:245,y:165},{x:295,y:130},{x:345,y:165},{x:105,y:105},{x:315,y:105}];
    all.slice(0,8).forEach(function(h,i){
      var p=positions[i]||{x:80+i*35,y:140};
      var line=document.createElementNS(ns,"line");
      line.setAttribute("x1",String(p.x));line.setAttribute("y1","90");line.setAttribute("x2",String(p.x));line.setAttribute("y2",String(p.y-10));line.setAttribute("stroke","#F8FAFC");line.setAttribute("stroke-width","3");
      svg.appendChild(line);
      var fill=(h&&h.status==="Ready")?"#FEF3C7":((h&&h.status==="Repair")?"#FECACA":"#CBD5E1");
      var body=document.createElementNS(ns,"ellipse");
      body.setAttribute("cx",String(p.x));body.setAttribute("cy",String(p.y+10));body.setAttribute("rx","24");body.setAttribute("ry","14");body.setAttribute("fill",fill);body.setAttribute("stroke","#0F172A");
      svg.appendChild(body);
      var head=document.createElementNS(ns,"circle");
      head.setAttribute("cx",String(p.x+20));head.setAttribute("cy",String(p.y));head.setAttribute("r","7");head.setAttribute("fill",fill);head.setAttribute("stroke","#0F172A");
      svg.appendChild(head);
      var ear=document.createElementNS(ns,"circle");
      ear.setAttribute("cx",String(p.x+16));ear.setAttribute("cy",String(p.y-8));ear.setAttribute("r","2");ear.setAttribute("fill","#0F172A");
      svg.appendChild(ear);
      var leg1=document.createElementNS(ns,"line");
      leg1.setAttribute("x1",String(p.x-10));leg1.setAttribute("y1",String(p.y+22));leg1.setAttribute("x2",String(p.x-12));leg1.setAttribute("y2",String(p.y+36));leg1.setAttribute("stroke","#0F172A");leg1.setAttribute("stroke-width","2");
      svg.appendChild(leg1);
      var leg2=document.createElementNS(ns,"line");
      leg2.setAttribute("x1",String(p.x+10));leg2.setAttribute("y1",String(p.y+22));leg2.setAttribute("x2",String(p.x+12));leg2.setAttribute("y2",String(p.y+36));leg2.setAttribute("stroke","#0F172A");leg2.setAttribute("stroke-width","2");
      svg.appendChild(leg2);
      var label=document.createElementNS(ns,"text");
      label.setAttribute("x",String(p.x));label.setAttribute("y",String(p.y+14));label.setAttribute("text-anchor","middle");label.setAttribute("font-size","7");label.setAttribute("fill","#0F172A");label.setAttribute("font-family","system-ui,sans-serif");
      label.textContent=(h&&h.name)?h.name:"Horse";
      svg.appendChild(label);
    });
    svgWrap.appendChild(svg);
  }
}

if(document.readyState==="loading"){
document.addEventListener("DOMContentLoaded",renderDashboard);
}else{
renderDashboard();
}
})();
