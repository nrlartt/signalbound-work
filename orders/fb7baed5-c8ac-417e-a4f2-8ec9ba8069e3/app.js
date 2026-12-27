(function(){
  'use strict';
  var RPC='https://ethereum-sepolia-rpc.publicnode.com';
  var providers=[];
  function discover(){
    try{window.dispatchEvent(new Event('eip6963:requestProvider'));}catch(e){}
    return providers.slice();
  }
  window.addEventListener('eip6963:announceProvider',function(e){
    if(e&&e.detail&&e.detail.provider){providers.push(e.detail);}
  });
  function parseBlockNumber(raw){
    if(raw===null||raw===undefined)return NaN;
    if(typeof raw==='number')return isFinite(raw)?Math.floor(raw):NaN;
    if(typeof raw==='bigint'){var nbi=Number(raw);return isFinite(nbi)?Math.floor(nbi):NaN;}
    if(typeof raw==='object'){
      if(Object.prototype.hasOwnProperty.call(raw,'result')){
        var nr=parseBlockNumber(raw.result);if(isFinite(nr))return nr;
      }
      if(Object.prototype.hasOwnProperty.call(raw,'number')){
        var nn=parseBlockNumber(raw.number);if(isFinite(nn))return nn;
      }
      return NaN;
    }
    var s=String(raw).trim();
    if(!s)return NaN;
    if(/^0x[0-9a-fA-F]+$/.test(s)){var n16=parseInt(s.slice(2),16);return isFinite(n16)?n16:NaN;}
    if(/^[0-9]+$/.test(s)){var n10=parseInt(s,10);return isFinite(n10)?n10:NaN;}
    return NaN;
  }
  function rpc(method,params,url){
    var endpoint=url||RPC;
    var ctrl=null;
    var timer=null;
    try{
      if(typeof AbortController!=='undefined'){
        ctrl=new AbortController();
        timer=setTimeout(function(){try{ctrl.abort();}catch(e){}},8000);
      }
    }catch(e){ctrl=null;timer=null;}
    var opts={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method:method,params:params||[]})};
    if(ctrl)opts.signal=ctrl.signal;
    return fetch(endpoint,opts)
      .then(function(r){if(timer)clearTimeout(timer);if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(function(j){if(j&&j.error)throw new Error(j.error.message||'RPC error');return j&&Object.prototype.hasOwnProperty.call(j,'result')?j.result:j;})
      .catch(function(err){if(timer)clearTimeout(timer);throw err;});
  }
  function pad32(value){
    var hex=typeof value==='bigint'?value.toString(16):String(value).replace(/^0x/,'');
    if(hex.length>64)throw new Error('value exceeds 32 bytes');
    return '0x'+hex.padStart(64,'0');
  }
  function formatWei(wei){
    var v=typeof wei==='bigint'?wei:BigInt(wei||0);
    var whole=v/1000000000000000000n;
    var frac=(v%1000000000000000000n).toString().padStart(18,'0').slice(0,6);
    return whole.toString()+'.'+frac+' ETH';
  }
  function formatUsdc(raw){
    var v=typeof raw==='bigint'?raw:BigInt(raw||0);
    var whole=v/1000000n;
    var frac=(v%1000000n).toString().padStart(6,'0');
    return whole.toString()+'.'+frac+' USDC';
  }
  function shortAddress(a){return a?a.slice(0,6)+'...'+a.slice(-4):'';}
  function storageGet(key){try{return localStorage.getItem(key);}catch(e){return null;}}
  function storageSet(key,val){try{localStorage.setItem(key,val);}catch(e){}}
  function waitForReceipt(hash,cb,url){
    var attempts=0;
    function poll(){
      rpc('eth_getTransactionReceipt',[hash],url).then(function(r){
        if(r&&r.blockNumber){if(cb)cb(null,r);return;}
        attempts+=1;
        if(attempts>120){if(cb)cb(new Error('receipt timeout'));return;}
        setTimeout(poll,4000);
      }).catch(function(err){attempts+=1;if(attempts>120){if(cb)cb(err||new Error('receipt timeout'));return;}setTimeout(poll,4000);});
    }
    setTimeout(poll,4000);
  }
  function connectWallet(){
    var eth=providers.length?providers[0].provider:window.ethereum;
    if(!eth){
      var account=document.getElementById('account');
      if(account)account.textContent='No wallet found. Install a browser wallet to continue.';
      return Promise.reject(new Error('no wallet'));
    }
    return eth.request({method:'eth_requestAccounts'}).then(function(accs){
      var a=accs&&accs[0];
      var account=document.getElementById('account');
      var network=document.getElementById('network');
      var balance=document.getElementById('balance');
      if(account)account.textContent=shortAddress(a);
      return eth.request({method:'eth_chainId'}).then(function(cid){
        if(network)network.textContent=cid==='0xaa36a7'?'Sepolia':cid;
        var switchBtn=document.getElementById('switch-btn');
        if(switchBtn)switchBtn.hidden=cid==='0xaa36a7';
        return eth.request({method:'eth_getBalance',params:[a,'latest']}).then(function(b){
          if(balance)balance.textContent=formatWei(b);
          return {account:a,chainId:cid};
        });
      });
    });
  }
  function switchToSepolia(){
    var eth=providers.length?providers[0].provider:window.ethereum;
    if(!eth)return Promise.reject(new Error('no wallet'));
    return eth.request({method:'wallet_switchEthereumChain',params:[{chainId:'0xaa36a7'}]}).catch(function(err){
      if(err&&err.code===4902){
        return eth.request({method:'wallet_addEthereumChain',params:[{chainId:'0xaa36a7',chainName:'Sepolia',rpcUrls:[RPC],nativeCurrency:{name:'Sepolia ETH',symbol:'ETH',decimals:18}}]});
      }
      throw err;
    });
  }
  function bindWalletChip(){
    var connectBtn=document.getElementById('connect-btn');
    if(connectBtn)connectBtn.addEventListener('click',function(){connectWallet().catch(function(){});});
    var switchBtn=document.getElementById('switch-btn');
    if(switchBtn)switchBtn.addEventListener('click',function(){switchToSepolia().catch(function(){});});
    var disconnectBtn=document.getElementById('disconnect-btn');
    if(disconnectBtn)disconnectBtn.addEventListener('click',function(){
      var account=document.getElementById('account');
      var network=document.getElementById('network');
      var balance=document.getElementById('balance');
      if(account)account.textContent='';
      if(network)network.textContent='';
      if(balance)balance.textContent='';
      if(switchBtn)switchBtn.hidden=true;
      if(disconnectBtn)disconnectBtn.hidden=true;
    });
    var eth=providers.length?providers[0].provider:window.ethereum;
    if(eth&&eth.on){
      eth.on('accountsChanged',function(accs){var a=accs&&accs[0];var account=document.getElementById('account');if(account)account.textContent=shortAddress(a);});
      eth.on('chainChanged',function(){window.location.reload();});
    }
  }
  function readSepoliaBlock(){
    var status=document.getElementById('rpc-status');
    if(!status)return;
    status.textContent='Checking Sepolia RPC...';
    rpc('eth_blockNumber',[],RPC).then(function(result){
      var n=parseBlockNumber(result);
      if(!isFinite(n)){status.textContent='Could not reach the Sepolia RPC.';return;}
      status.textContent='Sepolia RPC connected. Block '+n+'.';
    }).catch(function(){
      status.textContent='Could not reach the Sepolia RPC.';
    });
  }
  function init(){
    discover();
    bindWalletChip();
    var retryRpcBtn=document.getElementById('retry-rpc-btn');
    if(retryRpcBtn)retryRpcBtn.addEventListener('click',readSepoliaBlock);
    readSepoliaBlock();
    try{
      var record=storageGet('facet.zertz');
      var el=document.getElementById('zertz-record');
      if(el&&record)el.textContent=record;
    }catch(e){}
    try{
      var lookback=storageGet('facet.lookback');
      var info=document.getElementById('lookback-info');
      if(info&&lookback)info.textContent=lookback;
    }catch(e){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  window.FacetKit={
    rpc:rpc,
    discoverProviders:discover,
    getProviders:function(){return providers.slice();},
    pad32:pad32,
    formatWei:formatWei,
    formatUsdc:formatUsdc,
    shortAddress:shortAddress,
    storageGet:storageGet,
    storageSet:storageSet,
    waitForReceipt:waitForReceipt,
    connectWallet:connectWallet,
    switchToSepolia:switchToSepolia,
    readSepoliaBlock:readSepoliaBlock,
    parseBlockNumber:parseBlockNumber
  };
})();
