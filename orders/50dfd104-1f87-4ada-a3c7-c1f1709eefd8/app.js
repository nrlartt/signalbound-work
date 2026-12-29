(() => {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof navigator === "undefined") return;
  const decode = (value) => typeof value === "string"
    ? value.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&#x27;", "'").replaceAll("&amp;", "&")
    : String(value ?? "");
  const fallback = (text) => {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
    (document.body || document.documentElement).appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    const copied = typeof document.execCommand === "function" && document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("Copy failed");
  };
  const nativeWrite = navigator.clipboard && typeof navigator.clipboard.writeText === "function"
    ? navigator.clipboard.writeText.bind(navigator.clipboard)
    : null;
  const writeText = async (raw) => {
    const text = decode(raw);
    if (nativeWrite) {
      try { await nativeWrite(text); return; } catch { /* fall back inside sandboxed frame */ }
    }
    fallback(text);
  };
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = writeText;
    else Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  } catch { /* read-only clipboard prototype */ }
})();
(function(){
  'use strict';
  const SEPOLIA_RPC='https://ethereum-sepolia-rpc.publicnode.com';
  const SEPOLIA_CHAIN='0xaa36a7';
  const TIMEOUT=8000;
  const providers=[];
  let selectedProvider=null;
  let account=null;
  let chainId=null;

  function safeStorage(){try{return window.localStorage;}catch(e){return null;}}
  function shortAddress(a){return a?a.slice(0,6)+'...'+a.slice(-4):'';}
  function padWord(hex){const h=String(hex).replace(/^0x/,'');return '0x'+h.padStart(64,'0');}
  function formatWei(wei){const w=BigInt(wei);let whole=w/10n**18n;let frac=(w%10n**18n).toString().padStart(18,'0').replace(/0+$/,'');return frac?whole+'.'+frac:whole.toString();}
  function formatUsdc(raw){let r=BigInt(raw);const whole=r/10n**6n;const frac=(r%10n**6n).toString().padStart(6,'0').replace(/0+$/,'');return frac?whole+'.'+frac:whole.toString();}
  async function rpcCall(providerOrUrl,method,params){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),TIMEOUT);
    try{
      const url=typeof providerOrUrl==='string'?providerOrUrl:null;
      const body={jsonrpc:'2.0',id:Date.now(),method,params:params||[]};
      const res=await fetch(url||providerOrUrl.url||SEPOLIA_RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
      if(!res.ok) throw new Error('HTTP '+res.status);
      const json=await res.json();
      if(json.error) throw new Error(json.error.message||'RPC error');
      return json.result;
    }finally{clearTimeout(timer);}
  }
  async function request(method,params){
    let p=selectedProvider||window.ethereum;
    if(!p||typeof p.request!=='function') throw new Error('No wallet');
    return p.request({method,params});
  }
  async function waitForReceipt(hash){
    return new Promise((resolve)=>{
      const check=async()=>{
        try{
          let r=await request('eth_getTransactionReceipt',[hash]);
          if(r) resolve(r); else setTimeout(check,4000);
        }catch(e){setTimeout(check,4000);}
      };
      setTimeout(check,4000);
    });
  }
  function discover(){
    window.addEventListener('eip6963:announceProvider',(e)=>{if(e.detail&&e.detail.provider&&!providers.includes(e.detail.provider))providers.push(e.detail.provider);});
    try{window.dispatchEvent(new Event('eip6963:requestProvider'));}catch(e){}
    if(window.ethereum&&!providers.includes(window.ethereum))providers.push(window.ethereum);
  }
  async function connect(){
    discover();
    const list=providers.length?providers:(window.ethereum?[window.ethereum]:[]);
    if(!list.length){setStatus('No wallet found. Install a browser wallet to continue.');return;}
    try{
      const p=list[0];
      selectedProvider=p;
      const accs=await p.request({method:'eth_requestAccounts'});
      account=accs&&accs[0]?accs[0]:null;
      chainId=await p.request({method:'eth_chainId'});
      await refresh();
      if(p.on){
        p.on('accountsChanged',(accs)=>{account=accs&&accs[0]?accs[0]:null;refresh();});
        p.on('chainChanged',(cid)=>{chainId=cid;refresh();});
      }
    }catch(e){setStatus(e&&e.message?e.message:'Connection failed');}
  }
  async function refresh(){
    const acctEl=document.getElementById('account');
    const chainEl=document.getElementById('chain-name');
    const balEl=document.getElementById('sep-balance');
    let switchBtn=document.getElementById('switch-sepolia');
    let disc=document.getElementById('disconnect-wallet');
    if(!account){
      if(acctEl)acctEl.hidden=true;
      if(chainEl)chainEl.hidden=true;
      if(balEl)balEl.hidden=true;
      if(switchBtn)switchBtn.hidden=true;
      if(disc)disc.hidden=true;
      return;
    }
    if(acctEl){acctEl.hidden=false;acctEl.textContent=shortAddress(account);}
    if(chainEl){chainEl.hidden=false;chainEl.textContent=chainId===SEPOLIA_CHAIN?'Sepolia':'Chain '+chainId;}
    if(switchBtn)switchBtn.hidden=chainId===SEPOLIA_CHAIN;
    if(disc)disc.hidden=false;
    try{
      const bal=await request('eth_getBalance',[account,'latest']);
      if(balEl){balEl.hidden=false;balEl.textContent=formatWei(bal)+' ETH';}
    }catch(e){if(balEl){balEl.hidden=false;balEl.textContent='Balance unavailable';}}
  }
  async function switchSepolia(){
    try{
      await request('wallet_switchEthereumChain',[{chainId:SEPOLIA_CHAIN}]);
    }catch(e){
      if(e&&e.code===4902){
        try{await request('wallet_addEthereumChain',[{chainId:SEPOLIA_CHAIN,chainName:'Sepolia',rpcUrls:[SEPOLIA_RPC],nativeCurrency:{name:'Sepolia ETH',symbol:'ETH',decimals:18}}]);}
        catch(err){setStatus(err.message||'Could not add Sepolia');return;}
      }else{setStatus(e.message||'Switch failed');return;}
    }
    try{chainId=await request('eth_chainId');}catch(e){}
    await refresh();
  }
  function disconnect(){account=null;chainId=null;selectedProvider=null;refresh();setStatus('Disconnected');}
  function setStatus(msg){const el=document.getElementById('wallet-status');if(el)el.textContent=msg;}
  async function readSepolia(){
    setStatus('Loading Sepolia...');
    try{
      const block=await rpcCall(SEPOLIA_RPC,'eth_blockNumber',[]);
      setStatus('Sepolia block '+parseInt(block,16));
    }catch(e){
      setStatus('Could not reach the Sepolia RPC.');
      let retry=document.getElementById('retry-rpc');
      if(retry)retry.hidden=false;
    }
  }
  function renderSaved(){
    const s=safeStorage();
    const resEl=document.getElementById('tantrix-results');
    if(resEl&&s){
      try{
        const r=JSON.parse(s.getItem('gather.tantrix')||'null');
        if(r&&r.scores){resEl.textContent='Last result: '+r.scores[0]+' - '+r.scores[1]+' ('+(r.moves||0)+' moves)';}
      }catch(e){}
    }
    const capEl=document.getElementById('saved-share-cap');
    if(capEl&&s){
      const c=s.getItem('gather.sharecap');
      if(c)capEl.textContent='Saved cap: '+c+' bps';
    }
  }
  function bind(){
    const connectBtn=document.getElementById('connect-btn');
    if(connectBtn)connectBtn.addEventListener('click',connect);
    const switchBtn=document.getElementById('switch-sepolia');
    if(switchBtn)switchBtn.addEventListener('click',switchSepolia);
    const disc=document.getElementById('disconnect-wallet');
    if(disc)disc.addEventListener('click',disconnect);
    const retry=document.getElementById('retry-rpc');
    if(retry)retry.addEventListener('click',()=>{retry.hidden=true;readSepolia();});
    renderSaved();
    if(!window.ethereum&&!providers.length)readSepolia();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
  discover();
  window.GatherKit={
    providers,discover,connect,refresh,switchSepolia,disconnect,request,rpcCall,readSepolia,
    formatWei,formatUsdc,padWord,waitForReceipt,SEPOLIA_RPC,SEPOLIA_CHAIN,shortAddress,
    storage:safeStorage
  };
})();
