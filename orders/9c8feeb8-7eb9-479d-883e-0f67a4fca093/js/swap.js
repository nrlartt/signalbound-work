(function(){
  'use strict';
  const WETH='0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC='0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER='0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER='0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const FEE=3000;
  const MIN_BUDGET=200000000000000n; // 0.0002 ETH
  const MIN_TRADE=100000000000000n; // 0.0001 ETH
  const GAS_RESERVE=2000000000000000n; // 0.002 ETH
  const state={budget:null,slippage:50,trade:null,gas:null,quote:null,calldata:null,recipient:null,splitValid:false,submitting:false};
  function $(id){return document.getElementById(id);}
  function setStatus(id,text,cls){const el=$(id);if(!el)return;el.textContent=text;el.className=cls||'';}
  function parseEth(s){
    s=String(s||'').trim();
    if(!/^\d+(\.\d{0,18})?$/.test(s))return null;
    const [w,f='']=s.split('.');
    const frac=(f+'000000000000000000').slice(0,18);
    return BigInt(w)*1000000000000000000n+BigInt(frac||'0');
  }
  function fmtEth(v){let w=v/1000000000000000000n;let r=v%1000000000000000000n;return w+'.'+String(r).padStart(18,'0').replace(/0+$/,'');}
  function pad32(x){return x.toString(16).padStart(64,'0');}
  function addrWord(a){return a.toLowerCase().replace(/^0x/,'').padStart(64,'0');}
  function encodeQuote(amountIn){
    return '0xc6a5026a'+addrWord(WETH)+addrWord(USDC)+pad32(amountIn)+pad32(BigInt(FEE))+pad32(0n);
  }
  function encodeSwap(amountIn,amountOutMinimum,recipient){
    return '0x04e45aaf'+addrWord(WETH)+addrWord(USDC)+pad32(BigInt(FEE))+addrWord(recipient)+pad32(amountIn)+pad32(amountOutMinimum)+pad32(0n);
  }
  function decodeQuote(hex){
    const h=hex.replace(/^0x/,'');
    const amountOut=BigInt('0x'+h.slice(0,64));
    let gasEstimate=BigInt('0x'+h.slice(192,256));
    return {amountOut,gasEstimate};
  }
  function invalidate(){state.splitValid=false;state.trade=null;state.gas=null;state.quote=null;state.calldata=null;let btn=$('submit-swap-btn');if(btn)btn.disabled=true;setStatus('quote-status','Split invalidated by edit.','');}
  async function quoteBudget(budget){
    let w=Oscilla.wallet.getState();
    let b=parseEth(budget);
    if(b===null||b<MIN_BUDGET)throw new Error('Budget out of range');
    if(w.connected&&w.balance!==null){
      const max=w.balance-GAS_RESERVE;
      if(b>max)throw new Error('Budget exceeds spendable balance');
    }
    state.budget=b;
    state.recipient=w.connected?w.account:(state.recipient||null);
    // first quote B
    const qB=await Oscilla.rpc.post('eth_call',[{to:QUOTER,data:encodeQuote(b)},'latest'],8000);
    const gasPriceHex=await Oscilla.rpc.post('eth_gasPrice',[],8000);
    const gasPrice=BigInt(gasPriceHex);
    let gasEstimate=decodeQuote(qB).gasEstimate;
    let F=gasEstimate*gasPrice;
    let T=b-F;
    if(T<MIN_TRADE)throw new Error('Gas allowance leaves too little trade input');
    const qT=await Oscilla.rpc.post('eth_call',[{to:QUOTER,data:encodeQuote(T)},'latest'],8000);
    const qTDecoded=decodeQuote(qT);
    // wallet estimate
    if(w.connected){
      const estData=encodeSwap(T,0n,w.account);
      try{
        const estHex=await Oscilla.rpc.post('eth_estimateGas',[{to:ROUTER,data:estData,value:'0x'+T.toString(16),from:w.account}],8000);
        const est=BigInt(estHex);
        if(est>gasEstimate){
          gasEstimate=est;
          const newF=est*gasPrice;
          if(newF!==F){
            F=newF;
            T=b-F;
            if(T<MIN_TRADE)throw new Error('Gas allowance leaves too little trade input');
            const qFinal=await Oscilla.rpc.post('eth_call',[{to:QUOTER,data:encodeQuote(T)},'latest'],8000);
            const finalDecoded=decodeQuote(qFinal);
            state.quote=finalDecoded.amountOut;
            state.gas=gasEstimate;
            state.trade=T;
            state.calldata=encodeSwap(T,state.quote*(10000n-BigInt(state.slippage))/10000n,w.account);
            finishSplit();
            return {budget:b,trade:T,gas:F,quote:state.quote};
          }
        }
      }catch(e){throw new Error('Gas estimation failed');}
    }
    state.quote=qTDecoded.amountOut;
    state.gas=gasEstimate;
    state.trade=T;
    state.calldata=encodeSwap(T,state.quote*(10000n-BigInt(state.slippage))/10000n,w.account);
    finishSplit();
    return {budget:b,trade:T,gas:F,quote:state.quote};
  }
  function finishSplit(){
    state.splitValid=true;
    let btn=$('submit-swap-btn');
    let w=Oscilla.wallet.getState();
    if(btn)btn.disabled=!w.connected;
    renderSplit();
    updateReview();
  }
  function renderSplit(){
    const bar=$('split-bar');
    if(!bar||state.trade===null||state.budget===null)return;
    const tradePct=Number(state.trade*10000n/state.budget)/100;
    const gasPct=100-tradePct;
    const tp=$('trade-part');const gp=$('gas-part');
    if(tp){tp.style.width=tradePct+'%';tp.textContent='Trade '+tradePct.toFixed(1)+'%';}
    if(gp){gp.style.width=gasPct+'%';gp.textContent='Gas '+gasPct.toFixed(1)+'%';}
    const arith=$('split-arithmetic');
    if(arith)arith.textContent='B '+fmtEth(state.budget)+' ETH = T '+fmtEth(state.trade)+' ETH + F '+fmtEth(state.gas*0n+ (state.budget-state.trade))+' ETH';
  }
  function updateReview(){
    const t=$('review-trade');const g=$('review-gas');const m=$('review-minimum');let r=$('review-recipient');
    if(t&&state.trade!==null)t.textContent=fmtEth(state.trade)+' ETH';
    if(g&&state.trade!==null)g.textContent=fmtEth(state.budget-state.trade)+' ETH';
    if(m&&state.quote!==null){const min=state.quote*(10000n-BigInt(state.slippage))/10000n;m.textContent=min.toString();}
    if(r){let w=Oscilla.wallet.getState();r.textContent=w.connected?w.account:'Preview mode — no wallet connected';}
    let out=$('calldata-output');if(out&&state.calldata)out.textContent=state.calldata;
  }
  async function submitSwap(details){
    let w=Oscilla.wallet.getState();
    if(!w.connected||!state.splitValid||state.trade===null)return null;
    state.submitting=true;
    setStatus('submit-status','Waiting for wallet confirmation…','');
    let amountOutMinimum=state.quote*(10000n-BigInt(state.slippage))/10000n;
    let data=encodeSwap(state.trade,amountOutMinimum,w.account);
    state.calldata=data;
    updateReview();
    let hash;
    try{
      hash=await w.provider?w.provider.request({method:'eth_sendTransaction',params:[{from:w.account,to:ROUTER,data,value:'0x'+state.trade.toString(16)}]}):null;
      // provider is not in state; use window.ethereum via Oscilla wallet internals unavailable, so request through connect provider stored globally
    }catch(e){state.submitting=false;setStatus('submit-status','Transaction rejected or failed.','error');throw e;}
    if(!hash){state.submitting=false;setStatus('submit-status','No transaction hash returned.','error');return null;}
    setStatus('submit-status','Submitted '+hash+'. Waiting for receipt…','');
    pollReceipt(hash);
    return hash;
  }
  function pollReceipt(hash){
    let tries=0;
    const tick=async()=>{
      tries++;
      try{
        const receipt=await Oscilla.rpc.post('eth_getTransactionReceipt',[hash],8000);
        if(receipt){
          state.submitting=false;
          if(receipt.status==='0x1'){setStatus('submit-status','Success: '+hash,'ready');saveTx(hash,'success');}
          else {setStatus('submit-status','Reverted: '+hash,'error');saveTx(hash,'reverted');}
          return;
        }
      }catch(e){}
      if(tries<30)setTimeout(tick,4000);else {state.submitting=false;setStatus('submit-status','Receipt not found yet: '+hash,'');}
    };
    setTimeout(tick,4000);
  }
  function saveTx(hash,status){
    let list=Oscilla.storage.get('oscilla:swaps')||[];
    list.unshift({hash,status,time:new Date().toISOString(),trade:state.trade?state.trade.toString():null});
    Oscilla.storage.set('oscilla:swaps',list.slice(0,10));
    renderRecent();
  }
  function renderRecent(){
    const ul=$('recent-swaps');const empty=$('recent-swaps-empty');
    const list=Oscilla.storage.get('oscilla:swaps')||[];
    if(!ul)return;
    ul.innerHTML='';
    if(!list.length){if(empty)empty.hidden=false;return;}
    if(empty)empty.hidden=true;
    list.forEach(tx=>{
      const li=document.createElement('li');
      li.innerHTML='<strong>'+tx.status+'</strong> <code>'+tx.hash+'</code> <button type="button" class="secondary copy-btn" data-hash="'+tx.hash+'">Copy</button>';
      ul.appendChild(li);
    });
  }
  function copyText(text){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).catch(()=>fallback(text));}
    else fallback(text);
    function fallback(t){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);}
  }
  function bind(){
    const budget=$('budget-input');const slip=$('slippage-input');const quoteBtn=$('quote-btn');const submitBtn=$('submit-swap-btn');const copyBtn=$('copy-calldata-btn');
    if(budget){budget.addEventListener('input',invalidate);budget.addEventListener('change',invalidate);}
    if(slip){slip.addEventListener('input',()=>{const v=Number(slip.value);if(Number.isFinite(v)&&v>=0&&v<=500){state.slippage=v;invalidate();}else setStatus('quote-status','Slippage must be 0–500 bps.','error');});}
    if(quoteBtn){quoteBtn.addEventListener('click',async()=>{
      setStatus('quote-status','Quoting…','');
      try{
        const r=await quoteBudget(budget?budget.value:'');
        setStatus('quote-status','Split ready: trade '+fmtEth(r.trade)+' ETH, gas '+fmtEth(r.budget-r.trade)+' ETH.','ready');
      }catch(e){state.splitValid=false;const btn=$('submit-swap-btn');if(btn)btn.disabled=true;setStatus('quote-status',e.message||'Quote failed.','error');}
    });}
    if(submitBtn){submitBtn.addEventListener('click',async()=>{
      if(!state.splitValid){setStatus('submit-status','Split a budget first.','error');return;}
      try{await submitSwap({});}catch(e){setStatus('submit-status',e.message||'Submission failed.','error');}
    });}
    if(copyBtn){copyBtn.addEventListener('click',()=>{const out=$('calldata-output');if(out)copyText(out.textContent);});}
    document.addEventListener('click',e=>{const b=e.target.closest('.copy-btn');if(b&&b.dataset.hash)copyText(b.dataset.hash);});
    renderRecent();
    let w=Oscilla.wallet.getState();
    if(!w.connected)setStatus('swap-status','Preview mode — no wallet connected. Public read-only quotes and sample amounts are available; signing is disabled.','');
    else setStatus('swap-status','Connected '+w.short+' on '+w.chainId+'.','ready');
  }
  // provider access workaround: store provider on wallet state by monkey? app.js doesn't expose. Use window.ethereum fallback.
  const origSubmit=submitSwap;
  submitSwap=async function(details){
    const w=Oscilla.wallet.getState();
    const provider=window.ethereum||null;
    if(!provider||!w.connected){setStatus('submit-status','Connect a wallet to submit.','error');return null;}
    state.submitting=true;
    setStatus('submit-status','Waiting for wallet confirmation…','');
    const amountOutMinimum=state.quote*(10000n-BigInt(state.slippage))/10000n;
    const data=encodeSwap(state.trade,amountOutMinimum,w.account);
    state.calldata=data;updateReview();
    let hash;
    try{hash=await provider.request({method:'eth_sendTransaction',params:[{from:w.account,to:ROUTER,data,value:'0x'+state.trade.toString(16)}]});}
    catch(e){state.submitting=false;setStatus('submit-status','Transaction rejected or failed.','error');throw e;}
    if(!hash){state.submitting=false;setStatus('submit-status','No transaction hash returned.','error');return null;}
    setStatus('submit-status','Submitted '+hash+'. Waiting for receipt…','');
    pollReceipt(hash);
    return hash;
  };
  const Oscilla=window.Oscilla=window.Oscilla||{};
  Oscilla.swap={quoteBudget,submitSwap};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();