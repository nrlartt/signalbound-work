(function(){
  var data=window.CircusData||{shows:[]};
  function load(k,fallback){try{var v=localStorage.getItem(k);return v?JSON.parse(v):fallback;}catch(e){return fallback;}}
  var shows=load('ringlight.shows',(data.shows||[]).slice());
  var checks=load('ringlight.rigging',[]);
  var props=load('ringlight.props',[]);
  var filter=document.getElementById('export-filter');
  var body=document.getElementById('export-body');
  function rows(){
    var out=[];
    shows.forEach(function(s){out.push({type:'show',detail:s.title+' ('+s.acts+' acts)',date:s.date});});
    checks.forEach(function(c){out.push({type:'rigging',detail:c.act+' '+c.result,date:c.date});});
    props.forEach(function(p){out.push({type:'prop',detail:p.borrower+' - '+p.prop,date:p.due});});
    return out;
  }
  function render(){
    if(!body)return;body.innerHTML='';
    var f=filter?filter.value:'all';
    rows().filter(function(r){return f==='all'||r.type===f;}).forEach(function(r){
      var tr=document.createElement('tr');
      var td1=document.createElement('td');td1.textContent=r.type;tr.appendChild(td1);
      var td2=document.createElement('td');td2.textContent=r.detail;tr.appendChild(td2);
      var td3=document.createElement('td');td3.textContent=r.date;tr.appendChild(td3);
      body.appendChild(tr);
    });
  }
  if(filter)filter.addEventListener('change',render);
  var btn=document.getElementById('export-csv');
  if(btn)btn.addEventListener('click',function(){
    var csv='type,detail,date\n'+rows().map(function(r){return r.type+','+r.detail+','+r.date;}).join('\n');
    try{
      var blob=new Blob([csv],{type:'text/csv'});
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a');a.href=url;a.download='ringlight-circus.csv';a.click();URL.revokeObjectURL(url);
    }catch(e){}
  });
  render();
})();
