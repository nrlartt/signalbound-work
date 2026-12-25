(function(){
  'use strict';
  var RPC='https://ethereum-sepolia-rpc.publicnode.com';
  var CHAIN='0xaa36a7';
  var account=null, chainId=null, provider=null;
  var els={};
  function q(id){return document.getElementById(id);}
  function initEls(){
    els.connect=q('connect-btn'); els.account=q('account'); els.network=q('network');
    els.balance=q('balance'); els.switch=q('switch-btn'); els.disconnect=q('disconnect-btn');
    els.status=q('live-status');
  }
  function trunc(a){return a?a.slice(0,6)+'…'+a.slice(-4):'';}
  function rpc(method,params){
    var ctrl=new AbortController();
    var t=setTimeout(function(){ctrl.abort();},8000);
    return fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:method,params:params}),signal:ctrl.signal})
      .then(function(r){clearTimeout(t);return r.json();})
      .catch(function(e){clearTimeout(t);throw e;});
  }
  function pad32(value){return BigInt(value).toString(16).padStart(64,'0');}
  function weiToEth(wei){return (Number(wei)/1e18).toFixed(4)+' ETH';}
  function usdc6(wei){return (Number(wei)/1e6).toFixed(2)+' USDC';}
  function setNetwork(){
    if(!els.network)return;
    if(chainId===CHAIN){els.network.textContent='Sepolia';if(els.switch)els.switch.hidden=true;}
    else{els.network.textContent='Chain '+chainId;if(els.switch)els.switch.hidden=false;}
  }
  function refreshBalance(){
    if(!account){if(els.balance)els.balance.textContent='';return;}
    var p=provider&&provider.request?provider.request({method:'eth_getBalance',params:[account,'latest']}):rpc('eth_getBalance',[account,'latest']);
    p.then(function(r){
      var hex=r&&r.result?r.result:r;
      if(els.balance)els.balance.textContent=weiToEth(BigInt(hex));
      if(els.status)els.status.textContent='Sepolia data loaded.';
    }).catch(function(){
      if(els.status){els.status.textContent='Could not reach the Sepolia RPC.';
        var rb=document.createElement('button');rb.textContent='Retry';rb.addEventListener('click',refreshBalance);els.status.appendChild(rb);}
    });
  }
  function discoverProviders(){
    return new Promise(function(resolve){
      var found=[];
      function onAnnounce(e){if(e&&e.detail&&e.detail.provider)found.push(e.detail.provider);}
      window.addEventListener('eip6963:announceProvider',onAnnounce);
      window.dispatchEvent(new Event('eip6963:requestProvider'));
      setTimeout(function(){window.removeEventListener('eip6963:announceProvider',onAnnounce);resolve(found.length?found:(window.ethereum?[window.ethereum]:[]));},300);
    });
  }
  function connect(){
    discoverProviders().then(function(providers){
      if(!providers.length){if(els.status)els.status.textContent='No wallet found. Install a browser wallet to continue.';return;}
      provider=providers[0];
      return provider.request({method:'eth_requestAccounts'}).then(function(accs){
        account=accs&&accs[0]?accs[0]:null;
        if(els.account)els.account.textContent=trunc(account);
        if(els.disconnect)els.disconnect.hidden=false;
        if(els.connect)els.connect.hidden=true;
        return provider.request({method:'eth_chainId'});
      }).then(function(cid){chainId=cid;setNetwork();refreshBalance();});
    }).catch(function(e){if(els.status)els.status.textContent=e&&e.message?e.message:'Connection failed.';});
    if(provider&&provider.on){
      provider.on('accountsChanged',function(accs){account=accs&&accs[0]?accs[0]:null;if(els.account)els.account.textContent=trunc(account);if(account)refreshBalance();});
      provider.on('chainChanged',function(cid){chainId=cid;setNetwork();refreshBalance();});
    }
  }
  function switchChain(){
    if(!provider)return;
    provider.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN}]}).catch(function(err){
      if(err&&err.code===4902){
        provider.request({method:'wallet_addEthereumChain',params:[{chainId:CHAIN,chainName:'Sepolia',rpcUrls:[RPC],nativeCurrency:{name:'Sepolia ETH',symbol:'ETH',decimals:18}}]});
      }
    });
  }
  function disconnect(){
    account=null;chainId=null;provider=null;
    if(els.account)els.account.textContent='';
    if(els.balance)els.balance.textContent='';
    if(els.network)els.network.textContent='';
    if(els.connect)els.connect.hidden=false;
    if(els.disconnect)els.disconnect.hidden=true;
    if(els.switch)els.switch.hidden=true;
  }
  function pollReceipt(txHash,cb){
    var timer=null;
    function check(){
      var p=provider&&provider.request?provider.request({method:'eth_getTransactionReceipt',params:[txHash]}):rpc('eth_getTransactionReceipt',[txHash]);
      p.then(function(r){if(r&&r.result){cb(null,r.result);}else{timer=setTimeout(check,4000);}}).catch(function(e){cb(e);});
    }
    check();
    return function(){if(timer)clearTimeout(timer);};
  }
  function loadStats(){
    try{
      var raw=localStorage.getItem('coinrail.nimble');
      if(raw){var d=JSON.parse(raw);var el=q('nimble-stats');if(el)el.textContent='Runs: '+(d.runs||0)+', wins: '+(d.wins||0);}
    }catch(e){}
    try{
      var raw2=localStorage.getItem('coinrail.swaps');
      if(raw2){var s=JSON.parse(raw2);if(s&&s.length){var el2=q('bracket-floor');if(el2)el2.textContent='Last minOut: '+s[s.length-1].minOut;}}
    }catch(e){}
  }
  function bind(){
    initEls();
    if(els.connect)els.connect.addEventListener('click',connect);
    if(els.switch)els.switch.addEventListener('click',switchChain);
    if(els.disconnect)els.disconnect.addEventListener('click',disconnect);
    loadStats();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
  window.CoinKit={rpc:rpc,truncate:trunc,pad32:pad32,weiToEth:weiToEth,usdc6:usdc6,pollReceipt:pollReceipt,discoverProviders:discoverProviders};
  window.uiTestHooks={connect:connect,disconnect:disconnect,refreshBalance:refreshBalance};
})();
