(function(){
  'use strict';
  var RPC='https://ethereum-sepolia-rpc.publicnode.com';
  var TIMEOUT=8000;
  var MirrorKit={};
  function postRpc(url,method,params){
    return new Promise(function(resolve,reject){
      var ctrl=new AbortController();
      var t=setTimeout(function(){ctrl.abort();reject(new Error('timeout'));},TIMEOUT);
      fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:method,params:params||[]}),signal:ctrl.signal})
        .then(function(r){clearTimeout(t);return r.json();})
        .then(function(j){if(j&&j.error)reject(new Error(j.error.message));else resolve(j&&j.result);})
        .catch(function(e){clearTimeout(t);reject(e);});
    });
  }
  MirrorKit.postRpc=postRpc;
  function formatWei(v){var n=BigInt(v);var whole=n/1000000000000000000n;var frac=n%1000000000000000000n;return whole.toString()+'.'+frac.toString().padStart(18,'0');}
  MirrorKit.formatWei=formatWei;
  function formatUsdc(v){var n=BigInt(v);var whole=n/1000000n;var frac=n%1000000n;return whole.toString()+'.'+frac.toString().padStart(6,'0');}
  MirrorKit.formatUsdc=formatUsdc;
  function padWord(v){return BigInt(v).toString(16).padStart(64,'0');}
  MirrorKit.padWord=padWord;
  function waitForReceipt(hash,rpc,intervalMs,callback){
    var iv=intervalMs||4000;
    function check(){postRpc(rpc,'eth_getTransactionReceipt',[hash]).then(function(r){if(r)callback(null,r);else setTimeout(check,iv);}).catch(function(e){callback(e);});}
    setTimeout(check,iv);
  }
  MirrorKit.waitForReceipt=waitForReceipt;
  async function getBalance(address,rpc){return postRpc(rpc||RPC,'eth_getBalance',[address,'latest']);}
  MirrorKit.getBalance=getBalance;
  function shortAddress(a){return a?a.slice(0,6)+'...'+a.slice(-4):'';}
  function discoverProviders(){
    var found=[];
    if(window.ethereum)found.push(window.ethereum);
    try{
      window.addEventListener('eip6963:announceProvider',function(e){if(e&&e.detail&&e.detail.provider&&!found.includes(e.detail.provider))found.push(e.detail.provider);});
      window.dispatchEvent(new Event('eip6963:requestProvider'));
    }catch(e){}
    return found;
  }
  async function connectWallet(){
    var providers=discoverProviders();
    if(!providers.length){
      var el=document.getElementById('account');
      if(el)el.textContent='No wallet found. Install a browser wallet to continue.';
      return null;
    }
    try{
      var accounts=await providers[0].request({method:'eth_requestAccounts'});
      return accounts&&accounts.length?accounts[0]:null;
    }catch(e){return null;}
  }
  MirrorKit.connectWallet=connectWallet;
  MirrorKit.shortAddress=shortAddress;
  MirrorKit.RPC=RPC;
  window.MirrorKit=MirrorKit;

  var account=null,chainId=null;
  function render(){
    var accEl=document.getElementById('account');
    var netEl=document.getElementById('network');
    var balEl=document.getElementById('balance');
    if(account){
      if(accEl)accEl.textContent=shortAddress(account);
      if(netEl)netEl.textContent=chainId||'';
      getBalance(account,RPC).then(function(b){if(balEl)balEl.textContent=formatWei(b)+' ETH';}).catch(function(){if(balEl)balEl.textContent='Could not reach the Sepolia RPC.';});
    }else{
      if(accEl)accEl.textContent='';
      if(netEl)netEl.textContent='';
      if(balEl)balEl.textContent='';
    }
  }
  var cb=document.getElementById('connect-btn');
  if(cb)cb.addEventListener('click',async function(){account=await connectWallet();if(account){try{chainId=await window.ethereum.request({method:'eth_chainId'});}catch(e){chainId=null;}render();}});
  var sb=document.getElementById('switch-btn');
  if(sb)sb.addEventListener('click',async function(){
    if(!window.ethereum)return;
    try{await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:'0xaa36a7'}]});chainId='0xaa36a7';render();}
    catch(e){if(e&&e.code===4902){try{await window.ethereum.request({method:'wallet_addEthereumChain',params:[{chainId:'0xaa36a7',rpcUrls:[RPC],chainName:'Sepolia'}]});chainId='0xaa36a7';render();}catch(_){}}}
  });
  var db=document.getElementById('disconnect-btn');
  if(db)db.addEventListener('click',function(){account=null;chainId=null;render();});
  var rb=document.getElementById('retry-btn');
  if(rb)rb.addEventListener('click',function(){render();});
  if(window.ethereum){
    try{window.ethereum.on('accountsChanged',function(accs){account=accs&&accs.length?accs[0]:null;render();});}catch(e){}
    try{window.ethereum.on('chainChanged',function(c){chainId=c;render();});}catch(e){}
  }
  try{var tr=localStorage.getItem('mirror.trax');var el=document.getElementById('trax-results');if(el)el.textContent=tr||'No Trax results yet.';}catch(e){var el2=document.getElementById('trax-results');if(el2)el2.textContent='Storage unavailable.';}
  try{var gc=localStorage.getItem('mirror.gascap');var el3=document.getElementById('gas-cap');if(el3)el3.textContent=gc||'No saved gas cap.';}catch(e){var el4=document.getElementById('gas-cap');if(el4)el4.textContent='Storage unavailable.';}
})();
