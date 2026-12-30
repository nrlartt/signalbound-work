(function(){
  'use strict';
  const B=window.Burrwood||{};
  const store=B.storage||{get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}},remove(k){try{localStorage.removeItem(k);}catch(e){}}};
  const RPC=B.rpc&&B.rpc.request?B.rpc.request:null;
  const BRIDGE='0x1Af0494040d6904A9F3EE21921de4b359C736333';
  const ORDERLY_CHAIN='0x116c';
  const ORDERLY_RPC='https://testnet-rpc.orderly.org';
  const HISTORY_KEY='burrwood.bridge.history';
  const state={root:null,txHash:null,pollTimer:null,history:[],recipient:''};
  function $(id,root){return (root||document).querySelector('#'+id)||document.getElementById(id);}
  function rpc(m,p){if(!RPC)throw new Error('RPC unavailable');return RPC(m,p,8000);}
  function setStatus(t){const e=$('bridge-status',state.root);if(e)e.textContent=t;}
  function wallet(){return B.wallet&&B.wallet.state?B.wallet.state.account:null;}
  function provider(){return B.wallet&&B.wallet.provider?B.wallet.provider():null;}
  function parseEth(v){const n=Number(v);if(!Number.isFinite(n))return null;try{return BigInt(Math.round(n*1e18));}catch(e){return null;}}
  function padHex(v,n){return v.toString(16).padStart(n,'0');}
  function addrWord(a){return a.toLowerCase().replace(/^0x/,'').padStart(64,'0');}
  function uintWord(v){return padHex(v,64);}
  function validAddress(a){return /^0x[0-9a-fA-F]{40}$/.test(a)&&BigInt(a)!==0n;}
  function readInputs(){
    let amount=$('bridge-amount',state.root).value.trim();
    let recipient=$('bridge-recipient',state.root).value.trim();
    return {amount,recipient};
  }
  function validInputs(){
    const {amount,recipient}=readInputs();
    let eth=parseEth(amount);
    const bal=B.wallet&&B.wallet.state?B.wallet.state.eth:null;
    if(eth===null||eth<100000000000000n)return 'Enter at least 0.0001 ETH.';
    if(bal!=null&&eth>BigInt(Math.round((bal-0.002)*1e18)))return 'Amount exceeds balance minus 0.002 ETH.';
    if(!validAddress(recipient))return 'Enter a valid nonzero recipient address.';
    return null;
  }
  function buildCalldata(amount,recipient){
    const minGas=200000n;
    const extra='';
    return '0x9a2ac6d5'+addrWord(recipient)+uintWord(minGas)+uintWord(0)+'00'.repeat(0);
  }
  async function loadBalances(){
    let acct=wallet();if(!acct){$('bridge-balances',state.root).textContent='Sepolia ETH: -- Orderly Sepolia ETH: --';return;}
    let sepolia='--';let orderly='--';
    try{const eth=await rpc('eth_getBalance',[acct,'latest']);sepolia=(Number(BigInt(eth))/1e18).toFixed(4);}catch(e){sepolia='read failed';}
    try{
      let p=provider();
      if(p){
        const res=await p.request({method:'eth_getBalance',params:[acct,'latest']});
        // fallback not reliable; keep sepolia value
      }
    }catch(e){}
    try{
      // Orderly Sepolia balance via its RPC is not available in browser due to CORS/policy; attempt fetch with timeout
      const controller=new AbortController();const t=setTimeout(()=>controller.abort(),8000);
      let r=await fetch(ORDERLY_RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_getBalance',params:[acct,'latest']}),signal:controller.signal});
      clearTimeout(t);
      if(r.ok){const j=await r.json();if(j.result)orderly=(Number(BigInt(j.result))/1e18).toFixed(4);}
    }catch(e){orderly='unavailable';}
    $('bridge-balances',state.root).textContent='Sepolia ETH: '+sepolia+' Orderly Sepolia ETH: '+orderly;
  }
  function showReview(){let r=$('bridge-review',state.root);if(r)r.hidden=false;}
  function hideReview(){const r=$('bridge-review',state.root);if(r)r.hidden=true;}
  async function deposit(){
    let err=validInputs();if(err){setStatus(err);return;}
    const {amount,recipient}=readInputs();
    let amountIn=parseEth(amount);
    let calldata=buildCalldata(amountIn,recipient);
    $('bridge-amount-review',state.root).textContent='Amount: '+amount+' ETH';
    $('bridge-recipient-review',state.root).textContent='Recipient: '+recipient;
    $('bridge-calldata',state.root).textContent=calldata;
    state.pending={amount,recipient,amountIn,calldata};
    showReview();
    setStatus('Review the bridge, then confirm in your wallet.');
  }
  async function confirmBridge(){
    let p=provider();let acct=wallet();if(!p||!acct){setStatus('Connect a wallet first.');return;}
    const err=validInputs();if(err){setStatus(err);hideReview();return;}
    const {amount,recipient}=readInputs();
    const amountIn=parseEth(amount);
    const calldata=buildCalldata(amountIn,recipient);
    try{
      const hash=await p.request({method:'eth_sendTransaction',params:[{from:acct,to:BRIDGE,value:'0x'+amountIn.toString(16),data:calldata}]});
      state.txHash=hash;$('bridge-tx-hash',state.root).textContent=hash;$('copy-bridge-hash',state.root).disabled=false;
      $('bridge-receipt-status',state.root).textContent='Pending...';
      hideReview();pollReceipt();
    }catch(e){setStatus('Transaction failed: '+(e.message||e));}
  }
  function pollReceipt(){
    if(state.pollTimer)clearTimeout(state.pollTimer);
    let p=provider();if(!p||!state.txHash)return;
    p.request({method:'eth_getTransactionReceipt',params:[state.txHash]}).then(r=>{
      if(!r){state.pollTimer=setTimeout(pollReceipt,4000);return;}
      if(r.status==='0x1'){$('bridge-receipt-status',state.root).textContent='Confirmed in block '+Number(BigInt(r.blockNumber));saveHistory('confirmed');}
      else{$('bridge-receipt-status',state.root).textContent='Reverted.';saveHistory('reverted');}
    }).catch(e=>{$('bridge-receipt-status',state.root).textContent='Receipt read failed: '+(e.message||e);state.pollTimer=setTimeout(pollReceipt,4000);});
  }
  function saveHistory(status){
    const item={hash:state.txHash,status,time:new Date().toISOString(),amount:readInputs().amount,recipient:readInputs().recipient};
    state.history.unshift(item);state.history=state.history.slice(0,20);
    try{localStorage.setItem(HISTORY_KEY,JSON.stringify(state.history));}catch(e){}
    renderHistory();
  }
  function loadHistory(){try{state.history=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]');}catch(e){state.history=[];}renderHistory();}
  function renderHistory(){const ol=$('bridge-history',state.root);if(!ol)return;ol.innerHTML='';state.history.forEach(h=>{const li=document.createElement('li');li.textContent=h.time+' '+h.amount+' ETH to '+h.recipient+' '+h.status+' '+h.hash;ol.appendChild(li);});}
  function copyHash(){const h=state.txHash;if(!h)return;const ta=document.createElement('textarea');ta.value=h;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}document.body.removeChild(ta);setStatus('Hash copied.');}
  async function addOrderlySepolia(){
    const p=provider();if(!p){setStatus('No wallet found.');return;}
    try{
      await p.request({method:'wallet_addEthereumChain',params:[{chainId:ORDERLY_CHAIN,chainName:'Orderly Sepolia Testnet',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[ORDERLY_RPC],blockExplorerUrls:[]}]});
      setStatus('Orderly Sepolia added.');
    }catch(e){setStatus('Add chain failed: '+(e.message||e));}
  }
  function bind(){
    const amount=$('bridge-amount',state.root);if(amount)amount.addEventListener('input',hideReview);
    const recipient=$('bridge-recipient',state.root);if(recipient)recipient.addEventListener('input',hideReview);
    const bridgeBtn=$('bridge-button',state.root);if(bridgeBtn)bridgeBtn.addEventListener('click',deposit);
    const confirm=$('confirm-bridge',state.root);if(confirm)confirm.addEventListener('click',confirmBridge);
    const cancel=$('cancel-bridge',state.root);if(cancel)cancel.addEventListener('click',hideReview);
    const copy=$('copy-bridge-hash',state.root);if(copy)copy.addEventListener('click',copyHash);
    const add=$('add-orderly-sepolia',state.root);if(add)add.addEventListener('click',addOrderlySepolia);
  }
  function init(root){
    state.root=root||document;
    const acct=wallet();
    const recipientInput=$('bridge-recipient',state.root);
    if(recipientInput&&!recipientInput.value&&acct)recipientInput.value=acct;
    loadHistory();bind();loadBalances();
    if(B.wallet&&B.wallet.state&&B.wallet.state.account)setTimeout(loadBalances,500);
    return {deposit,addOrderlySepolia};
  }
  const api={init,deposit,addOrderlySepolia};
  if(window.Burrwood)window.Burrwood.Bridge=api;else window.Burrwood={Bridge:api};
})();