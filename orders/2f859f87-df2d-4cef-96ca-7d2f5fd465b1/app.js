document.addEventListener('DOMContentLoaded',function(){
  const page=document.body.getAttribute('data-page');
  if(page==='explorer') initExplorer();
  if(page==='simulator') initSimulator();
});

function initExplorer(){
  const status=document.getElementById('status');
  const errorBanner=document.getElementById('error-banner');
  const retryBtn=document.getElementById('retry-btn');
  const skeleton=document.getElementById('skeleton');
  const list=document.getElementById('protocols-list');
  const bookmarksEl=document.getElementById('bookmarks');
  const offline=document.getElementById('offline-notice');
  const search=document.getElementById('search');
  const category=document.getElementById('category-filter');
  const chain=document.getElementById('chain-filter');
  const sort=document.getElementById('sort-control');
  let protocols=[];
  let bookmarks=JSON.parse(localStorage.getItem('cinderdex-bookmarks')||'[]');

  function renderBookmarks(){
    bookmarksEl.innerHTML='';
    bookmarks.forEach(function(name){
      let card=document.createElement('div');
      card.className='card';
      card.textContent=name;
      bookmarksEl.appendChild(card);
    });
    if(!bookmarks.length) bookmarksEl.textContent='No bookmarked protocols yet.';
  }

  function render(){
    const filtered=filterProtocols(protocols,{search:search.value,category:category.value,chain:chain.value,sort:sort.value});
    list.innerHTML='';
    if(!filtered.length){list.textContent='No protocols match the current filters.';return;}
    filtered.forEach(function(p){
      const card=document.createElement('div');
      card.className='card';
      const title=document.createElement('h3');
      title.textContent=p.name;
      const meta=document.createElement('p');
      meta.textContent=p.category+' | '+p.chains.join(', ')+' | TVL $'+p.tvl.toLocaleString();
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent='Bookmark';
      btn.addEventListener('click',function(){
        if(!bookmarks.includes(p.name)){bookmarks.push(p.name);localStorage.setItem('cinderdex-bookmarks',JSON.stringify(bookmarks));renderBookmarks();}
      });
      card.appendChild(title);card.appendChild(meta);card.appendChild(btn);
      list.appendChild(card);
    });
  }

  async function load(){
    status.textContent='Loading protocols...';
    errorBanner.hidden=true;
    skeleton.hidden=false;
    list.innerHTML='';
    offline.hidden=navigator.onLine;
    try{
      const res=await fetch('https://api.llama.fi/protocols');
      if(!res.ok) throw new Error('bad status');
      const data=await res.json();
      protocols=Array.isArray(data)?data:[];
      skeleton.hidden=true;
      status.textContent='Loaded '+protocols.length+' protocols.';
      render();
    }catch(e){
      skeleton.hidden=true;
      status.textContent='Protocol data unavailable.';
      errorBanner.hidden=false;
    }
  }

  retryBtn.addEventListener('click',load);
  [search,category,chain,sort].forEach(function(el){el.addEventListener('input',render);el.addEventListener('change',render);});
  renderBookmarks();
  load();
}

function initSimulator(){
  const deposit=document.getElementById('deposit');
  const ratio=document.getElementById('ratio');
  const ratioValue=document.getElementById('ratio-value');
  const feeApr=document.getElementById('fee-apr');
  const days=document.getElementById('days');
  const ilValue=document.getElementById('il-value');
  const feeValue=document.getElementById('fee-value');
  const netValue=document.getElementById('net-value');
  const saveBtn=document.getElementById('save-scenario');
  const clearBtn=document.getElementById('clear-scenarios');
  const scenariosEl=document.getElementById('scenarios');
  const chartPath=document.getElementById('payoff-path');

  function update(){
    const r=Number(ratio.value);
    ratioValue.textContent=r.toFixed(2);
    const il=calcImpermanentLoss(r);
    const fees=calcFeeEarnings(deposit.value,feeApr.value,days.value);
    const net=calcNetPnl(deposit.value,r,feeApr.value,days.value);
    ilValue.textContent=(il*100).toFixed(2)+'%';
    feeValue.textContent='$'+fees.toFixed(2);
    netValue.textContent='$'+net.toFixed(2);
    let d='';
    for(let i=0;i<=40;i++){
      const x=0.1+i*(9.9/40);
      const y=calcImpermanentLoss(x)*100;
      const px=10+i*7.75;
      const py=90-y*2;
      d += (i===0?'M':'L')+px.toFixed(1)+','+py.toFixed(1)+' ';
    }
    chartPath.setAttribute('d',d.trim());
  }

  function renderScenarios(){
    let saved=JSON.parse(localStorage.getItem('cinderdex-scenarios')||'[]');
    scenariosEl.innerHTML='';
    if(!saved.length){scenariosEl.textContent='No saved scenarios.';return;}
    saved.forEach(function(s){
      const p=document.createElement('p');
      p.textContent='Deposit $'+s.deposit+' | ratio '+s.ratio+' | APR '+s.feeApr+'% | days '+s.days+' | net $'+s.net;
      scenariosEl.appendChild(p);
    });
  }

  [deposit,ratio,feeApr,days].forEach(function(el){el.addEventListener('input',update);});
  saveBtn.addEventListener('click',function(){
    const saved=JSON.parse(localStorage.getItem('cinderdex-scenarios')||'[]');
    saved.push({deposit:deposit.value,ratio:ratio.value,feeApr:feeApr.value,days:days.value,net:calcNetPnl(deposit.value,ratio.value,feeApr.value,days.value).toFixed(2)});
    localStorage.setItem('cinderdex-scenarios',JSON.stringify(saved));
    renderScenarios();
  });
  clearBtn.addEventListener('click',function(){
    localStorage.removeItem('cinderdex-scenarios');
    renderScenarios();
  });
  renderScenarios();
  update();
}
