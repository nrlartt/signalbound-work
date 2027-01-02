const BOOKMARK_KEY='harborlend-atlas:bookmarks';
const GLOSSARY=[
 {term:'Collateral',definition:'Assets pledged to secure a loan.'},
 {term:'Health factor',definition:'A ratio showing how close a position is to liquidation.'},
 {term:'Liquidation threshold',definition:'The collateral value percentage at which liquidation can occur.'},
 {term:'TVL',definition:'Total value locked in a protocol.'},
 {term:'CDP',definition:'Collateralized debt position backed by locked assets.'}
];
function readBookmarks(){try{return JSON.parse(localStorage.getItem(BOOKMARK_KEY)||'[]');}catch(e){return [];}}
function writeBookmarks(items){localStorage.setItem(BOOKMARK_KEY,JSON.stringify(items));}
async function fetchProtocols(){
  const response=await fetch('https://api.llama.fi/protocols');
  if(!response.ok) throw new Error('HTTP '+response.status);
  const data=await response.json();
  return Array.isArray(data)?data:[];
}
function protocolCard(item,isBookmarked){
  let li=document.createElement('li');
  li.className='protocol-card';
  li.innerHTML='<strong>'+item.name+'</strong><span>'+ (item.category||'Unknown') + ' · ' + (Array.isArray(item.chains)?item.chains.join(', '):item.chain||'Unknown') + '</span><span>TVL: '+formatUsd(item.tvl)+'</span><span>24h: '+Number(item.change_1d||item.change24h||0).toFixed(2)+'%</span>';
  const button=document.createElement('button');
  button.type='button';
  button.textContent=isBookmarked?'Remove bookmark':'Bookmark';
  button.addEventListener('click',()=>{
    let bookmarks=readBookmarks();
    const next=isBookmarked?bookmarks.filter(x=>x.name!==item.name):bookmarks.concat([{name:item.name,category:item.category,tvl:item.tvl}]);
    writeBookmarks(next);
    render();
  });
  li.appendChild(button);
  return li;
}
let protocols=[];
function render(){
  let list=document.getElementById('protocolList');
  if(!list) return;
  const filters={query:document.getElementById('search').value,category:document.getElementById('categoryFilter').value,chain:document.getElementById('chainFilter').value,sort:document.getElementById('sortBy').value};
  const filtered=filterProtocols(protocols,filters);
  list.innerHTML='';
  filtered.forEach(item=>list.appendChild(protocolCard(item,readBookmarks().some(x=>x.name===item.name))));
  document.getElementById('emptyState').hidden=filtered.length!==0;
  const bookmarks=document.getElementById('bookmarks');
  if(bookmarks){
    const saved=readBookmarks();
    bookmarks.innerHTML='';
    saved.forEach(item=>{const li=document.createElement('li');li.className='protocol-card';li.textContent=item.name+' · '+formatUsd(item.tvl);bookmarks.appendChild(li);});
    document.getElementById('bookmarksEmpty').hidden=saved.length!==0;
  }
}
async function loadExplorer(){
  const skeleton=document.getElementById('skeleton');
  let error=document.getElementById('errorBanner');
  let status=document.getElementById('status');
  if(skeleton) skeleton.hidden=false;
  if(error) error.hidden=true;
  if(status) status.textContent='Loading protocols...';
  try{
    protocols=await fetchProtocols();
    if(skeleton) skeleton.hidden=true;
    if(status) status.textContent=protocols.length?'Loaded '+protocols.length+' protocols.':'No protocols available.';
    render();
  }catch(e){
    if(skeleton) skeleton.hidden=true;
    if(error) error.hidden=false;
    if(status) status.textContent='Unable to load protocol data.';
    if(!navigator.onLine) document.getElementById('offlineNotice').hidden=false;
  }
}
function renderGlossary(){
  const list=document.getElementById('glossaryList');
  if(!list) return;
  const query=document.getElementById('glossarySearch').value;
  const terms=searchGlossary(GLOSSARY,query);
  list.innerHTML='';
  terms.forEach(term=>{const dt=document.createElement('dt');dt.textContent=term.term;const dd=document.createElement('dd');dd.textContent=term.definition;list.appendChild(dt);list.appendChild(dd);});
  document.getElementById('glossaryEmpty').hidden=terms.length!==0;
}
function renderCompare(){
  const choices=document.getElementById('compareChoices');
  if(!choices) return;
  choices.innerHTML='';
  protocols.forEach(item=>{
    const label=document.createElement('label');
    const input=document.createElement('input');
    input.type='checkbox';
    input.value=item.name;
    input.addEventListener('change',()=>{
      const selected=Array.from(choices.querySelectorAll('input:checked')).slice(0,3).map(x=>x.value);
      choices.querySelectorAll('input').forEach(box=>{if(!box.checked && selected.length>=3) box.disabled=true; else box.disabled=false;});
      drawCompare(selected);
    });
    label.appendChild(input);
    label.appendChild(document.createTextNode(item.name));
    choices.appendChild(label);
  });
}
function drawCompare(selected){
  const chart=document.getElementById('tvlChart');
  const table=document.getElementById('metricsTable');
  if(!chart||!table) return;
  const rows=selected.map(name=>protocols.find(p=>p.name===name)).filter(Boolean);
  chart.innerHTML='';
  const max=Math.max(1,...rows.map(r=>Number(r.tvl||0)));
  rows.forEach((row,index)=>{
    const y=30+index*60;
    const width=(Number(row.tvl||0)/max)*500;
    const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('x','120');rect.setAttribute('y',String(y));rect.setAttribute('width',String(width));rect.setAttribute('height','36');rect.setAttribute('fill','#0f766e');
    const text=document.createElementNS('http://www.w3.org/2000/svg','text');
    text.setAttribute('x','10');text.setAttribute('y',String(y+23));text.textContent=row.name;
    chart.appendChild(text);chart.appendChild(rect);
  });
  const header=table.querySelector('thead tr');
  header.innerHTML='<th>Metric</th>'+rows.map(r=>'<th>'+r.name+'</th>').join('');
  const body=table.querySelector('tbody');
  body.innerHTML='';
  const metrics=[['TVL',r=>formatUsd(r.tvl)],['24h change',r=>Number(r.change_1d||r.change24h||0).toFixed(2)+'%'],['Category',r=>r.category||'Unknown'],['Chains',r=>Array.isArray(r.chains)?r.chains.join(', '):r.chain||'Unknown']];
  metrics.forEach(([label,fn])=>{const tr=document.createElement('tr');tr.innerHTML='<th>'+label+'</th>'+rows.map(r=>'<td>'+fn(r)+'</td>').join('');body.appendChild(tr);});
}
async function loadCompare(){
  const status=document.getElementById('compareStatus');
  let error=document.getElementById('compareError');
  if(status) status.textContent='Loading protocols...';
  if(error) error.hidden=true;
  try{
    protocols=await fetchProtocols();
    if(status) status.textContent='Loaded '+protocols.length+' protocols.';
    renderCompare();
  }catch(e){
    if(error) error.hidden=false;
    if(status) status.textContent='Unable to load protocol data.';
  }
}
function calculateHealth(event){
  event.preventDefault();
  const result=document.getElementById('healthResult');
  const error=document.getElementById('healthError');
  const collateralValue=document.getElementById('collateral').value;
  const debtValue=document.getElementById('debt').value;
  const thresholdValue=document.getElementById('threshold').value;
  if(collateralValue===''||debtValue===''||thresholdValue===''){
    error.hidden=false;
    error.textContent='Enter valid non-negative values and a threshold between 0 and 1.';
    result.textContent='';
    return;
  }
  const hf=healthFactor(collateralValue,debtValue,thresholdValue);
  if(hf===null){error.hidden=false;error.textContent='Enter valid non-negative values and a threshold between 0 and 1.';result.textContent='';return;}
  error.hidden=true;
  result.textContent='Health factor: '+(hf===Infinity?'Infinity':hf.toFixed(4));
}
function init(){
  if(document.getElementById('protocolList')){loadExplorer();document.getElementById('search').addEventListener('input',render);document.getElementById('categoryFilter').addEventListener('change',render);document.getElementById('chainFilter').addEventListener('change',render);document.getElementById('sortBy').addEventListener('change',render);document.getElementById('retryButton').addEventListener('click',loadExplorer);}
  if(document.getElementById('compareChoices')){loadCompare();document.getElementById('compareRetry').addEventListener('click',loadCompare);}
  if(document.getElementById('glossaryList')){renderGlossary();document.getElementById('glossarySearch').addEventListener('input',renderGlossary);document.getElementById('healthForm').addEventListener('submit',calculateHealth);}
}
document.addEventListener('DOMContentLoaded',init);
