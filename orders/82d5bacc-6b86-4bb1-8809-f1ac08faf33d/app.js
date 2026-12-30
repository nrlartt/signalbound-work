(function(){
  'use strict';
  const RPC='https://ethereum-sepolia-rpc.publicnode.com';
  const SEPOLIA='0xaa36a7';
  const CHAIN={chainId:SEPOLIA,chainName:'Sepolia',nativeCurrency:{name:'Sepolia Ether',symbol:'ETH',decimals:18},rpcUrls:[RPC],blockExplorerUrls:['https://sepolia.etherscan.io']};
  const USDC='0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const store={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}},remove(k){try{localStorage.removeItem(k);}catch(e){}}};
  const state={providers:[],provider:null,account:null,chainId:null,eth:null,usdc:null,busy:false};
  function short(a){return a?a.slice(0,6)+'...'+a.slice(-4):'';}
  function setStatus(t){const e=document.getElementById('wallet-control');if(e)e.textContent=t;}
  function rpcCall(method,params,timeout){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeout||8000);
    return fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method, params:params||[]}),signal:controller.signal})
      .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(j=>{clearTimeout(timer);if(j.error)throw new Error(j.error.message||'RPC error');return j.result;})
      .catch(e=>{clearTimeout(timer);throw e;});
  }
  function hexBalance(v){return Number(BigInt(v))/1e18;}
  function readBalances(){
    if(!state.account||!state.provider)return Promise.resolve();
    return Promise.all([
      rpcCall('eth_getBalance',[state.account,'latest']),
      rpcCall('eth_call',[{to:USDC,data:'0x70a08231'+state.account.slice(2).padStart(64,'0')},'latest'])
    ]).then(([eth,usdc])=>{state.eth=hexBalance(eth);state.usdc=Number(BigInt(usdc))/1e6;render();}).catch(()=>{state.eth=null;state.usdc=null;render('Balance read failed');});
  }
  function render(msg){
    const el=document.getElementById('wallet-control');if(!el)return;
    if(!state.account){el.innerHTML='<span>Preview mode: no wallet connected</span> <button type="button" id="connect-wallet">Connect wallet</button>'+(msg?' <span>'+msg+'</span>':'');bind();return;}
    const net=state.chainId===SEPOLIA?'Sepolia':'Chain '+state.chainId;
    el.innerHTML='<span>'+short(state.account)+' · '+net+'</span> <span>ETH '+(state.eth==null?'--':state.eth.toFixed(4))+'</span> <span>USDC '+(state.usdc==null?'--':state.usdc.toFixed(2))+'</span> <button type="button" id="disconnect-wallet">Disconnect</button> <button type="button" id="switch-sepolia">Switch Sepolia</button>'+(msg?' <span>'+msg+'</span>':'');
    bind();
  }
  function bind(){
    const c=document.getElementById('connect-wallet');if(c)c.onclick=connect;
    const d=document.getElementById('disconnect-wallet');if(d)d.onclick=disconnect;
    const s=document.getElementById('switch-sepolia');if(s)s.onclick=switchSepolia;
  }
  function discover(){
    state.providers=[];
    window.addEventListener('eip6963:announceProvider',e=>{if(e.detail&&e.detail.provider)state.providers.push(e.detail);});
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    setTimeout(()=>{if(!state.providers.length&&window.ethereum)state.providers=[{info:{name:'Injected'},provider:window.ethereum}];},300);
  }
  function provider(){return state.providers.length?state.providers[0].provider:(window.ethereum||null);}
  function connect(){
    let p=provider();if(!p){setStatus('No wallet found; preview mode');return;}state.provider=p;
    p.request({method:'eth_requestAccounts'}).then(accs=>{state.account=accs&&accs[0]?accs[0].toLowerCase():null;return p.request({method:'eth_chainId'});}).then(c=>{state.chainId=c;render();readBalances();}).catch(e=>render(e.message||'Connection failed'));
    if(p.on){p.on('accountsChanged',a=>{state.account=a&&a[0]?a[0].toLowerCase():null;render();readBalances();});p.on('chainChanged',c=>{state.chainId=c;render();readBalances();});}
  }
  function disconnect(){state.provider=null;state.account=null;state.chainId=null;state.eth=null;state.usdc=null;render();}
  function switchSepolia(){
    const p=state.provider||provider();if(!p){render('No wallet');return;}
    p.request({method:'wallet_switchEthereumChain',params:[{chainId:SEPOLIA}]}).then(()=>{state.chainId=SEPOLIA;render();readBalances();}).catch(e=>{if(e&&e.code===4902){p.request({method:'wallet_addEthereumChain',params:[CHAIN]}).then(()=>{state.chainId=SEPOLIA;render();readBalances();}).catch(x=>render(x.message||'Add chain failed'));}else render(e.message||'Switch failed');});
  }
  function initHeader(){discover();setTimeout(()=>{render();},400);}
  window.Burrwood={initHeader,storage:store,rpc:{request:rpcCall,readBalance:hexBalance},wallet:{connect,disconnect,switchSepolia,state,provider,readBalances,render}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initHeader);else initHeader();
})();