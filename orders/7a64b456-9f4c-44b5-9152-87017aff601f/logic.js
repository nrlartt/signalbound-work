function formatUsd(value){
  const number=Number(value||0);
  if(!Number.isFinite(number)) return '$0';
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(number);
}
function filterProtocols(items,filters){
  const query=(filters.query||'').toLowerCase().trim();
  return items.filter(item=>{
    const matchesQuery=!query || String(item.name||'').toLowerCase().includes(query);
    const matchesCategory=filters.category==='all' || item.category===filters.category;
    const matchesChain=filters.chain==='all' || (Array.isArray(item.chains)?item.chains.includes(filters.chain):item.chain===filters.chain);
    return matchesQuery && matchesCategory && matchesChain;
  }).sort((a,b)=>{
    if(filters.sort==='name') return String(a.name||'').localeCompare(String(b.name||''));
    if(filters.sort==='change') return Number(b.change_1d||b.change24h||0)-Number(a.change_1d||a.change24h||0);
    return Number(b.tvl||0)-Number(a.tvl||0);
  });
}
function healthFactor(collateral,debt,threshold){
  const c=Number(collateral), d=Number(debt), t=Number(threshold);
  if(!Number.isFinite(c)||!Number.isFinite(d)||!Number.isFinite(t)||c<0||d<0||t<=0||t>1) return null;
  if(d===0) return Infinity;
  return (c*t)/d;
}
function searchGlossary(terms,query){
  const q=(query||'').toLowerCase().trim();
  if(!q) return terms.slice();
  return terms.filter(term=>term.term.toLowerCase().includes(q)||term.definition.toLowerCase().includes(q));
}
if(typeof module!=='undefined'){module.exports={formatUsd,filterProtocols,healthFactor,searchGlossary};}
