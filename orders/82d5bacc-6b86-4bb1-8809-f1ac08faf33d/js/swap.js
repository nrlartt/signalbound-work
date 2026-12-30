(function(){
  'use strict';
  const B=window.Burrwood||{};
  const store=B.storage||{get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}},remove(k){try{localStorage.removeItem(k);}catch(e){}}};
  const RPC=B.rpc&&B.rpc.request?B.rpc.request:null;
  const WETH='0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC='0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER='0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER='0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const HISTORY_KEY='burrwood.swap.history';
  const state={root:null,blockTimer:null,block:null,quote:null,txHash:null,pollTimer:null,history:[]};
  function $(id,root){return (root||document).querySelector('#'+id)||document.getElementById(id);}
  function rpc(m,p){if(!RPC)throw new Error('RPC unavailable');return RPC(m,p,8000);}
  function setStatus(t){let e=$('swap-status',state.root);if(e)e.textContent=t;}
  function wallet(){return B.wallet&&B.wallet.state?B.wallet.state.account:null;}
  function provider(){return B.wallet&&B.wallet.provider?B.wallet.provider():null;}
  function parseEth(v){const n=Number(v);if(!Number.isFinite(n))return null;try{return BigInt(Math.round(n*1e18));}catch(e){return null;}}
  function padHex(v,n){return v.toString(16).padStart(n,'0');}
  function addrWord(a){return a.toLowerCase().replace(/^0x/,'').padStart(64,'0');}
  function uintWord(v){return padHex(v,64);}
  function readInputs(){
    const amount=$('swap-amount',state.root).value.trim();
    const slippage=Number($('swap-slippage',state.root).value);
    const limit=Number($('swap-block-limit',state.root).value);
    return {amount,slippage,limit};
  }
  function validInputs(){
    const {amount,slippage,limit}=readInputs();
    let eth=parseEth(amount);
    const bal=B.wallet&&B.wallet.state?B.wallet.state.eth:null;
    if(eth===null||eth<100000000000000n)return 'Enter at least 0.0001 ETH.';
    if(bal!=null&&eth>BigInt(Math.round((bal-0.002)*1e18)))return 'Amount exceeds balance minus 0.002 ETH.';
    if(!Number.isInteger(slippage)||slippage<0||slippage>500)return 'Slippage must be 0 to 500 bps.';
    if(!Number.isInteger(limit)||limit<12||limit>180)return 'Block limit must be 12 to 180 seconds.';
    return null;
  }
  function drawTimeline(ts,limit){
    const svg=$('swap-timeline',state.root);if(!svg)return;
    let now=Math.floor(Date.now()/1000);let age=now-ts;
    const width=360;const left=20;const right=340;const y=40;
    const max=Math.max(limit,age,1);const scale=(right-left)/max;
    svg.innerHTML='';
    const line=document.createElementNS('http://www.w3.org/2000/svg','line');line.setAttribute('x1',left);line.setAttribute('y1',y);line.setAttribute('x2',right);line.setAttribute('y2',y);line.setAttribute('stroke','#9CA3AF');svg.appendChild(line);
    let block=document.createElementNS('http://www.w3.org/2000/svg','circle');block.setAttribute('cx',left);block.setAttribute('cy',y);block.setAttribute('r','5');block.setAttribute('fill','#F9FAFB');svg.appendChild(block);
    const nowX=left+Math.min(age,max)*scale;const nowDot=document.createElementNS('http://www.w3.org/2000/svg','circle');nowDot.setAttribute('cx',nowX);nowDot.setAttribute('cy',y);nowDot.setAttribute('r','5');nowDot.setAttribute('fill','#365314');svg.appendChild(nowDot);
    const limitX=left+Math.min(limit,max)*scale;const mark=document.createElementNS('http://www.w3.org/2000/svg','line');mark.setAttribute('x1',limitX);mark.setAttribute('y1',y-12);mark.setAttribute('x2',limitX);mark.setAttribute('y2',y+12);mark.setAttribute('stroke','#b91c1c');svg.appendChild(mark);
  }
  function clearBlockTimer(){if(state.blockTimer){clearTimeout(state.blockTimer);state.blockTimer=null;}}
  function scheduleRefresh(){
    clearBlockTimer();
    if(!state.block||!state.block.valid)return;
    state.blockTimer=setTimeout(()=>{
      let now=Math.floor(Date.now()/1000);let age=now-state.block.timestamp;
      if(age>state.block.limit){state.block.valid=false;$('swap-button',state.root).disabled=true;setStatus('The latest block is too old.');return;}
      drawTimeline(state.block.timestamp,state.block.limit);
      scheduleRefresh();
    },5000);
  }
  async function checkBlockAge(){
    let err=validInputs();if(err){setStatus(err);return false;}
    const {limit}=readInputs();
    clearBlockTimer();state.block=null;$('swap-button',state.root).disabled=true;
    try{
      const block=await rpc('eth_getBlockByNumber',['latest',false]);
      const ts=Number(BigInt(block.timestamp));const now=Math.floor(Date.now()/1000);const age=now-ts;
      state.block={timestamp:ts,limit,age};
      if(ts>now+15){state.block.valid=false;setStatus('Block time looks wrong.');drawTimeline(ts,limit);return false;}
      if(age>limit){state.block.valid=false;setStatus('The latest block is too old.');drawTimeline(ts,limit);return false;}
      state.block.valid=true;state.block.age=age;
      drawTimeline(ts,limit);
      await quote();
      $('swap-button',state.root).disabled=false;
      setStatus('Block age '+age+'s. Quote ready.');
      scheduleRefresh();
      return true;
    }catch(e){state.block=null;setStatus('Block read failed: '+(e.message||e));return false;}
  }
  async function quote(){
    let err=validInputs();if(err){setStatus(err);return null;}
    const {amount,slippage}=readInputs();const amountIn=parseEth(amount);
    const data='0xc6a5026a'+addrWord(WETH)+addrWord(USDC)+uintWord(amountIn)+uintWord(3000)+uintWord(0);
    try{
      const res=await rpc('eth_call',[{to:QUOTER,data},'latest']);
      const amountOut=BigInt('0x'+res.slice(2,66));
      const minOut=amountOut*(10000n-BigInt(slippage))/10000n;
      const calldata='0x04e45aaf'+addrWord(WETH)+addrWord(USDC)+uintWord(3000)+addrWord(wallet())+uintWord(amountIn)+uintWord(minOut)+uintWord(0);
      state.quote={amountIn,amountOut,minOut,calldata,slippage};
      $('swap-quote',state.root).textContent='Quote: '+(Number(amountOut)/1e6).toFixed(6)+' USDC';
      $('swap-minimum',state.root).textContent='Minimum output: '+(Number(minOut)/1e6).toFixed(6)+' USDC';
      $('swap-calldata',state.root).textContent=calldata;
      return state.quote;
    }catch(e){setStatus('Quote failed: '+(e.message||e));return null;}
  }
  function showReview(){
    let r=$('swap-review',state.root);if(r)r.hidden=false;
  }
  function hideReview(){const r=$('swap-review',state.root);if(r)r.hidden=true;}
  async function swap(){
    const err=validInputs();if(err){setStatus(err);return;}
    if(!state.block||!state.block.valid){let ok=await checkBlockAge();if(!ok)return;}
    if(!state.quote)await quote();
    if(!state.quote){setStatus('Quote unavailable.');return;}
    showReview();
    setStatus('Review the swap, then confirm in your wallet.');
  }
  async function confirmSwap(){
    let p=provider();let acct=wallet();if(!p||!acct){setStatus('Connect a wallet first.');return;}
    const ok=await checkBlockAge();if(!ok){hideReview();return;}
    if(!state.quote)await quote();
    const {amountIn,minOut,calldata}=state.quote;
    try{
      const hash=await p.request({method:'eth_sendTransaction',params:[{from:acct,to:ROUTER,value:'0x'+amountIn.toString(16),data:calldata}]});
      state.txHash=hash;$('swap-tx-hash',state.root).textContent=hash;$('copy-tx-hash',state.root).disabled=false;
      $('swap-receipt-status',state.root).textContent='Pending...';
      hideReview();pollReceipt();
    }catch(e){setStatus('Transaction failed: '+(e.message||e));}
  }
  function pollReceipt(){
    if(state.pollTimer)clearTimeout(state.pollTimer);
    const p=provider();if(!p||!state.txHash)return;
    p.request({method:'eth_getTransactionReceipt',params:[state.txHash]}).then(r=>{
      if(!r){state.pollTimer=setTimeout(pollReceipt,4000);return;}
      if(r.status==='0x1'){$('swap-receipt-status',state.root).textContent='Confirmed in block '+Number(BigInt(r.blockNumber));saveHistory('confirmed');}
      else{$('swap-receipt-status',state.root).textContent='Reverted.';saveHistory('reverted');}
    }).catch(e=>{$('swap-receipt-status',state.root).textContent='Receipt read failed: '+(e.message||e);state.pollTimer=setTimeout(pollReceipt,4000);});
  }
  function saveHistory(status){
    const item={hash:state.txHash,status,time:new Date().toISOString(),amount:readInputs().amount};
    state.history.unshift(item);state.history=state.history.slice(0,20);
    try{localStorage.setItem(HISTORY_KEY,JSON.stringify(state.history));}catch(e){}
    renderHistory();
  }
  function loadHistory(){try{state.history=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]');}catch(e){state.history=[];}renderHistory();}
  function renderHistory(){const ol=$('swap-history',state.root);if(!ol)return;ol.innerHTML='';state.history.forEach(h=>{const li=document.createElement('li');li.textContent=h.time+' '+h.amount+' ETH '+h.status+' '+h.hash;ol.appendChild(li);});}
  async function loadBalances(){
    const acct=wallet();if(!acct)return;
    try{
      const eth=await rpc('eth_getBalance',[acct,'latest']);
      const usdc=await rpc('eth_call',[{to:USDC,data:'0x70a08231'+acct.slice(2).padStart(64,'0')},'latest']);
      const e=Number(BigInt(eth))/1e18;const u=Number(BigInt(usdc))/1e6;
      $('swap-balances',state.root).textContent='ETH balance: '+e.toFixed(4)+' USDC balance: '+u.toFixed(2);
    }catch(e){$('swap-balances',state.root).textContent='Balance read failed';}
  }
  function copyHash(){const h=state.txHash;if(!h)return;const ta=document.createElement('textarea');ta.value=h;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}document.body.removeChild(ta);setStatus('Hash copied.');}
  function clearCheck(){clearBlockTimer();state.block=null;state.quote=null;$('swap-button',state.root).disabled=true;hideReview();$('swap-quote',state.root).textContent='Quote: --';$('swap-minimum',state.root).textContent='Minimum output: --';}
  function bind(){
    const ids=['swap-amount','swap-slippage','swap-block-limit'];
    ids.forEach(id=>{const el=$(id,state.root);if(el)el.addEventListener('input',clearCheck);});
    const check=$('check-block-age',state.root);if(check)check.addEventListener('click',checkBlockAge);
    const swapBtn=$('swap-button',state.root);if(swapBtn)swapBtn.addEventListener('click',swap);
    const confirm=$('confirm-swap',state.root);if(confirm)confirm.addEventListener('click',confirmSwap);
    const cancel=$('cancel-swap',state.root);if(cancel)cancel.addEventListener('click',hideReview);
    const copy=$('copy-tx-hash',state.root);if(copy)copy.addEventListener('click',copyHash);
  }
  function init(root){
    state.root=root||document;
    loadHistory();bind();loadBalances();
    if(B.wallet&&B.wallet.state&&B.wallet.state.account)setTimeout(loadBalances,500);
    return {checkBlockAge,quote,swap};
  }
  const api={init,checkBlockAge,quote,swap};
  if(window.Burrwood)window.Burrwood.Swap=api;else window.Burrwood={Swap:api};
})();
