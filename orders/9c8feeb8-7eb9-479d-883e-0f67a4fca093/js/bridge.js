(function(){
  'use strict';
  const BRIDGE='0xd7DF54b3989855eb66497301a4aAEc33Dbb3F8DE';
  const WORLD_RPC='https://worldchain-sepolia.g.alchemy.com/public';
  const WORLD_CHAIN='0x12c1';
  const MIN_AMOUNT=100000000000000n;
  const GAS_RESERVE=2000000000000000n;
  const MIN_GAS=200000;
  const state={amount:null,recipient:null,calldata:null,submitting:false};
  function $(id){return document.getElementById(id);}
  function setStatus(id,text,cls){const el=$(id);if(!el)return;el.textContent=text;el.className=cls||'';}
  function parseEth(s){s=String(s||'').trim();if(!/^\d+(\.\d{0,18})?$/.test(s))return null;const [w,f='']=s.split('.');const frac=(f+'000000000000000000').slice(0,18);return BigInt(w)*1000000000000000000n+BigInt(frac||'0');}
  function fmtEth(v){let w=v/1000000000000000000n;let r=v%1000000000000000000n;return w+'.'+String(r).padStart(18,'0').replace(/0+$/,'');}
  function pad32(x){return x.toString(16).padStart(64,'0');}
  function addrWord(a){return a.toLowerCase().replace(/^0x/,'').padStart(64,'0');}
  function validAddress(a){return /^0x[0-9a-fA-F]{40}$/.test(String(a||'').trim());}
  function encodeDeposit(recipient){
    return '0x9a2ac6d5'+addrWord(recipient)+pad32(BigInt(MIN_GAS))+pad32(96n)+pad32(0n);
  }
  async function rpcPost(url,method,params,timeoutMs){
    const controller=new AbortController();const t=setTimeout(()=>controller.abort(),timeoutMs||8000);
    try{
      const res=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method,params:params||[]}),signal:controller.signal});
      const json=await res.json();if(json.error)throw new Error(json.error.message||'RPC error');return json.result;
    }finally{clearTimeout(t);}
  }
  async function quoteDeposit(amount,recipient){
    let w=Oscilla.wallet.getState();
    let a=parseEth(amount);
    if(a===null||a<MIN_AMOUNT)throw new Error('Amount must be at least 0.0001 ETH');
    let r=String(recipient||'').trim();
    if(!r){if(w.connected)r=w.account;else throw new Error('Enter a recipient address');}
    if(!validAddress(r))throw new Error('Recipient must be 0x plus 40 hex digits');
    if(w.connected&&w.balance!==null){const max=w.balance-GAS_RESERVE;if(a>max)throw new Error('Amount exceeds spendable balance');}
    state.amount=a;state.recipient=r.toLowerCase();state.calldata=encodeDeposit(state.recipient);
    updateReview();
    await refreshBalances();
    return {amount:a,recipient:state.recipient,calldata:state.calldata};
  }
  function updateReview(){
    let r=$('review-recipient');const a=$('review-amount');let out=$('calldata-output');
    if(r&&state.recipient)r.textContent=state.recipient;
    if(a&&state.amount!==null)a.textContent=fmtEth(state.amount)+' ETH';
    if(out&&state.calldata)out.textContent=state.calldata;
    const btn=$('submit-deposit-btn');if(btn)btn.disabled=!(state.amount!==null&&state.recipient&&Oscilla.wallet.getState().connected);
  }
  async function refreshBalances(){
    let w=Oscilla.wallet.getState();
    const sep=$('sepolia-balance');
    if(sep){if(w.connected&&w.balance!==null)sep.textContent=fmtEth(w.balance)+' ETH';else if(w.connected)sep.textContent='Loading…';else sep.textContent='Preview mode';}
    const dest=$('destination-balance');const l2=$('l2-status');
    const account=w.connected?w.account:state.recipient;
    if(!account){if(dest)dest.textContent='Unavailable';return;}
    try{
      const hex=await rpcPost(WORLD_RPC,'eth_getBalance',[account,'latest'],8000);
      if(dest)dest.textContent=fmtEth(BigInt(hex))+' ETH';
      if(l2)setStatus('l2-status','Destination RPC available.','ready');
    }catch(e){
      if(dest)dest.textContent='Unavailable';
      if(l2)setStatus('l2-status','Destination RPC unavailable; Sepolia actions still work.','error');
    }
  }
  async function submitDeposit(details){
    let w=Oscilla.wallet.getState();
    if(!w.connected||state.amount===null||!state.recipient)return null;
    state.submitting=true;
    setStatus('submit-status','Waiting for wallet confirmation…','');
    let provider=window.ethereum||null;
    if(!provider){state.submitting=false;setStatus('submit-status','No wallet provider found.','error');return null;}
    let hash;
    try{hash=await provider.request({method:'eth_sendTransaction',params:[{from:w.account,to:BRIDGE,data:state.calldata,value:'0x'+state.amount.toString(16)}]});}
    catch(e){state.submitting=false;setStatus('submit-status','Transaction rejected or failed.','error');throw e;}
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
        if(receipt){state.submitting=false;if(receipt.status==='0x1'){setStatus('submit-status','Success: '+hash,'ready');saveTx(hash,'success');}else{setStatus('submit-status','Reverted: '+hash,'error');saveTx(hash,'reverted');}return;}
      }catch(e){}
      if(tries<30)setTimeout(tick,4000);else{state.submitting=false;setStatus('submit-status','Receipt not found yet: '+hash,'');}
    };
    setTimeout(tick,4000);
  }
  function saveTx(hash,status){
    let list=Oscilla.storage.get('oscilla:deposits')||[];
    list.unshift({hash,status,time:new Date().toISOString(),amount:state.amount?state.amount.toString():null,recipient:state.recipient});
    Oscilla.storage.set('oscilla:deposits',list.slice(0,10));
    renderRecent();
  }
  function renderRecent(){
    const ul=$('recent-deposits');const empty=$('recent-deposits-empty');
    const list=Oscilla.storage.get('oscilla:deposits')||[];
    if(!ul)return;ul.innerHTML='';
    if(!list.length){if(empty)empty.hidden=false;return;}
    if(empty)empty.hidden=true;
    list.forEach(tx=>{
      const li=document.createElement('li');
      li.innerHTML='<strong>'+tx.status+'</strong> <code>'+tx.hash+'</code> <button type="button" class="secondary copy-btn" data-hash="'+tx.hash+'">Copy</button>';
      ul.appendChild(li);
    });
  }
  function copyText(text){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).catch(()=>fallback(text));}else fallback(text);
    function fallback(t){const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);}
  }
  async function addNetwork(){
    const provider=window.ethereum||null;if(!provider){setStatus('bridge-status','No wallet provider found.','error');return;}
    try{await provider.request({method:'wallet_addEthereumChain',params:[{chainId:WORLD_CHAIN,chainName:'World Chain Sepolia',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[WORLD_RPC]}]});setStatus('bridge-status','World Chain Sepolia added.','ready');}
    catch(e){setStatus('bridge-status',e&&e.message?e.message:'Could not add network.','error');}
  }
  function bind(){
    const amount=$('bridge-amount');const recipient=$('bridge-recipient');const quoteBtn=$('quote-deposit-btn');const submitBtn=$('submit-deposit-btn');const copyBtn=$('copy-calldata-btn');const addBtn=$('add-network-btn');
    if(quoteBtn)quoteBtn.addEventListener('click',async()=>{
      setStatus('quote-status','Validating deposit…','');
      try{const r=await quoteDeposit(amount?amount.value:'',recipient?recipient.value:'');setStatus('quote-status','Deposit ready: '+fmtEth(r.amount)+' ETH to '+r.recipient+'.','ready');}
      catch(e){state.amount=null;state.calldata=null;updateReview();setStatus('quote-status',e.message||'Quote failed.','error');}
    });
    if(submitBtn)submitBtn.addEventListener('click',async()=>{
      if(state.amount===null||!state.recipient){setStatus('submit-status','Quote a deposit first.','error');return;}
      try{await submitDeposit({});}catch(e){setStatus('submit-status',e.message||'Submission failed.','error');}
    });
    if(copyBtn)copyBtn.addEventListener('click',()=>{const out=$('calldata-output');if(out)copyText(out.textContent);});
    if(addBtn)addBtn.addEventListener('click',addNetwork);
    document.addEventListener('click',e=>{const b=e.target.closest('.copy-btn');if(b&&b.dataset.hash)copyText(b.dataset.hash);});
    renderRecent();refreshBalances();
    const w=Oscilla.wallet.getState();
    if(!w.connected)setStatus('bridge-status','Preview mode — no wallet connected. Public read-only quotes and sample amounts are available; signing is disabled.','');
    else setStatus('bridge-status','Connected '+w.short+' on '+w.chainId+'.','ready');
  }
  const Oscilla=window.Oscilla=window.Oscilla||{};
  Oscilla.bridge={quoteDeposit,submitDeposit};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();
