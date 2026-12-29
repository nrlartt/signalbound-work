(function(){
  function load(){try{return JSON.parse(localStorage.getItem('ringlight.props')||'null')||[];}catch(e){return [];}}
  function save(v){try{localStorage.setItem('ringlight.props',JSON.stringify(v));}catch(e){}}
  var loans=load();
  var form=document.getElementById('prop-form');
  var status=document.getElementById('prop-status');
  var list=document.getElementById('prop-list');
  function render(){
    if(!list)return;list.innerHTML='';
    var today=new Date().toISOString().slice(0,10);
    loans.forEach(function(l,i){
      var li=document.createElement('li');li.className='card';
      li.textContent=l.borrower+' - '+l.prop+' due '+l.due;
      if(!l.returned&&l.due<today){var b=document.createElement('span');b.className='badge overdue';b.textContent='Overdue';li.appendChild(b);}
      if(!l.returned){var btn=document.createElement('button');btn.textContent='Return';btn.addEventListener('click',function(){l.returned=true;save(loans);render();});li.appendChild(btn);}
      list.appendChild(li);
    });
  }
  if(form)form.addEventListener('submit',function(e){
    e.preventDefault();
    var borrower=document.getElementById('prop-borrower').value.trim();
    var prop=document.getElementById('prop-name').value.trim();
    var due=document.getElementById('prop-due').value;
    if(borrower.length<2||borrower.length>40){status.textContent='Enter a borrower name.';return;}
    if(loans.some(function(l){return l.prop===prop&&!l.returned;})){status.textContent='Prop already on loan.';return;}
    loans.push({borrower:borrower,prop:prop,due:due,returned:false});save(loans);status.textContent='Lent.';render();
  });
  render();
})();