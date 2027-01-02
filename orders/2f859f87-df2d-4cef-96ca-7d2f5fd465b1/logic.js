function calcImpermanentLoss(priceRatio){
  const r=Number(priceRatio);
  if(!Number.isFinite(r)||r<=0) return 0;
  return (2*Math.sqrt(r))/(1+r)-1;
}
function calcFeeEarnings(deposit,feeApr,days){
  const d=Number(deposit),a=Number(feeApr),t=Number(days);
  if(!Number.isFinite(d)||!Number.isFinite(a)||!Number.isFinite(t)) return 0;
  return d*(a/100)*(t/365);
}
function calcNetPnl(deposit,priceRatio,feeApr,days){
  const il=calcImpermanentLoss(priceRatio);
  return calcFeeEarnings(deposit,feeApr,days)+Number(deposit)*il;
}
function normalizeProtocol(p){
  return {
    id:p.id||p.name,
    name:p.name||'Unknown',
    category:p.category||'Other',
    chains:Array.isArray(p.chains)?p.chains:[],
    tvl:Number(p.tvl)||0,
    change24h:Number(p.change_1d)||0
  };
}
function filterProtocols(list,options){
  const search=(options.search||'').toLowerCase();
  const category=options.category||'all';
  const chain=options.chain||'all';
  const sort=options.sort||'tvl';
  let out=list.map(normalizeProtocol).filter(p=>{
    if(search && !p.name.toLowerCase().includes(search)) return false;
    if(category!=='all' && p.category!==category) return false;
    if(chain!=='all' && !p.chains.includes(chain)) return false;
    return true;
  });
  out.sort((a,b)=>{
    if(sort==='name') return a.name.localeCompare(b.name);
    if(sort==='change') return b.change24h-a.change24h;
    return b.tvl-a.tvl;
  });
  return out;
}
if(typeof module!=='undefined'){module.exports={calcImpermanentLoss,calcFeeEarnings,calcNetPnl,normalizeProtocol,filterProtocols};}
