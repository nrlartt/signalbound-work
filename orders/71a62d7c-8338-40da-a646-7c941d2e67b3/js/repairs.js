(function(){
function load(){try{return JSON.parse(localStorage.getItem("fair.repairs")||"null")||[];}catch(e){return [];}}
function save(v){try{localStorage.setItem("fair.repairs",JSON.stringify(v));}catch(e){}}
var data=load();
var form=document.getElementById("repair-form");
var target=document.getElementById("repair-target");
var msg=document.getElementById("repair-message");
var list=document.getElementById("repair-list");
var fair=window.FairData||{horses:[],lights:[]};
if(target){
  (fair.horses||[]).forEach(function(h){var o=document.createElement("option");o.value="horse-"+h.id;o.textContent=h.name;target.appendChild(o);});
  (fair.lights||[]).forEach(function(c){var o=document.createElement("option");o.value="circuit-"+c.id;o.textContent=c.name;target.appendChild(o);});
}
function render(){
  if(!list){return;}
  list.innerHTML="";
  if(!data.length){
    var empty=document.createElement("li");
    empty.className="empty";
    empty.textContent="No repairs logged yet.";
    list.appendChild(empty);
    return;
  }
  data.forEach(function(e,i){
    var li=document.createElement("li");
    li.className="card";
    var text=document.createElement("span");
    text.textContent=(e.target||"Item")+" - "+(e.note||"")+" - "+(e.date||"")+(e.done?" (done)":"");
    li.appendChild(text);
    if(!e.done){
      var b=document.createElement("button");
      b.type="button";
      b.textContent="Mark done";
      b.className="action-btn";
      b.setAttribute("data-index",String(i));
      li.appendChild(document.createTextNode(" "));
      li.appendChild(b);
    }
    list.appendChild(li);
  });
}
if(list){
  list.addEventListener("click",function(ev){
    var btn=ev.target&&ev.target.closest?ev.target.closest("button[data-index]"):null;
    if(!btn){return;}
    var idx=Number(btn.getAttribute("data-index"));
    if(!Number.isInteger(idx)||!data[idx]){return;}
    data[idx].done=true;
    save(data);
    if(msg){msg.textContent="Repair marked as done.";}
    render();
  });
}
if(form){
  form.addEventListener("submit",function(ev){
    ev.preventDefault();
    var noteEl=document.getElementById("repair-note");
    var dateEl=document.getElementById("repair-date");
    var note=noteEl?noteEl.value:"";
    var d=dateEl?dateEl.value:"";
    if(note.length<2||note.length>80){
      if(msg){msg.textContent="Note must be 2 to 80 characters.";}
      return;
    }
    var opt=(target&&target.options&&target.selectedIndex>=0)?target.options[target.selectedIndex]:null;
    var targetName=opt?opt.textContent:(target?target.value:"Item");
    data.push({target:targetName,note:note,date:d,done:false});
    save(data);
    if(msg){msg.textContent="Saved.";}
    render();
    if(form.reset){form.reset();}
  });
}
render();
})();
