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
  const RPC='https://ethereum-sepolia-rpc.publicnode.com';
  const SEPOLIA='0xaa36a7';
  const state={account:null,chainId:null,balance:null,providers:[],provider:null,preview:true};
  function norm(a){return a?String(a).toLowerCase():null;}
  function storage(){try{return window.localStorage;}catch(e){return null;}}
  const Oscilla=window.Oscilla=window.Oscilla||{};
  Oscilla.storage={
    get(key){let s=storage();if(!s)return null;try{const v=s.getItem(key);if(v===null)return null;try{return JSON.parse(v);}catch(e){return v;}}catch(e){return null;}},
    set(key,value){let s=storage();if(!s)return false;try{s.setItem(key,typeof value==='string'?value:JSON.stringify(value));return true;}catch(e){return false;}}
  };
  Oscilla.rpc={
    async post(method,params,timeoutMs){
      const controller=new AbortController();
      const t=setTimeout(()=>controller.abort(),timeoutMs||8000);
      try{
        const res=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:Date.now(),method, params:params||[]}),signal:controller.signal});
        const json=await res.json();
        if(json.error)throw new Error(json.error.message||'RPC error');
        return json.result;
      }finally{clearTimeout(t);}
    }
  };
  function shortAddr(a){return a?a.slice(0,6)+'...'+a.slice(-4):'';}
  function emit(){if(typeof Oscilla.onWalletChange==='function')Oscilla.onWalletChange(Oscilla.wallet.getState());}
  async function refreshBalance(){
    if(!state.account||!state.chainId)return;
    try{const hex=await Oscilla.rpc.post('eth_getBalance',[state.account,'latest'],8000);state.balance=BigInt(hex);}catch(e){state.balance=null;}
  }
  async function switchSepolia(){
    if(!state.provider)return;
    try{await state.provider.request({method:'wallet_switchEthereumChain',params:[{chainId:SEPOLIA}]});}
    catch(e){
      if(e&&e.code===4902){
        await state.provider.request({method:'wallet_addEthereumChain',params:[{chainId:SEPOLIA,chainName:'Sepolia',nativeCurrency:{name:'Sepolia Ether',symbol:'ETH',decimals:18},rpcUrls:[RPC]}]});
      }else throw e;
    }
  }
  Oscilla.wallet={
    getState(){return {connected:!!state.account,account:state.account,chainId:state.chainId,balance:state.balance,preview:state.preview,short:shortAddr(state.account)};},
    async connect(){
      const p=state.providers[0]||window.ethereum||null;
      if(!p){state.preview=true;emit();return Oscilla.wallet.getState();}
      state.provider=p;state.preview=false;
      const accounts=await p.request({method:'eth_requestAccounts'});
      state.account=norm(accounts&&accounts[0]);
      state.chainId=await p.request({method:'eth_chainId'});
      if(state.chainId!==SEPOLIA)await switchSepolia();
      state.chainId=await p.request({method:'eth_chainId'});
      await refreshBalance();
      emit();
      return Oscilla.wallet.getState();
    },
    disconnect(){state.account=null;state.chainId=null;state.balance=null;state.provider=null;state.preview=true;emit();return Oscilla.wallet.getState();},
    setProvider(p){state.provider=p;}
  };
  window.addEventListener('eip6963:announceProvider',(e)=>{if(e.detail&&e.detail.provider)state.providers.push(e.detail.provider);});
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  if(window.ethereum&&!state.providers.length)state.providers=[window.ethereum];
  function bindProvider(p){
    if(!p||p.__oscillaBound)return;p.__oscillaBound=true;
    p.on&&p.on('accountsChanged',(as)=>{state.account=norm(as&&as[0]);refreshBalance().then(emit);});
    p.on&&p.on('chainChanged',(c)=>{state.chainId=c;refreshBalance().then(emit);});
  }
  const origConnect=Oscilla.wallet.connect;
  Oscilla.wallet.connect=async function(){const r=await origConnect();bindProvider(state.provider);return r;};
  Oscilla.ui={
    focusVisible(){
      if(document.getElementById('oscilla-focus-style'))return;
      let s=document.createElement('style');s.id='oscilla-focus-style';
      s.textContent=':focus-visible{outline:3px solid #FCD34D;outline-offset:2px;}';
      document.head.appendChild(s);
    }
  };
  Oscilla.nav={
    render(route){
      Oscilla.ui.focusVisible();
      let header=document.querySelector('header.oscilla-nav');
      if(!header){header=document.createElement('header');header.className='oscilla-nav';document.body.insertBefore(header,document.body.firstChild);}
      const links=[['index.html','Home'],['board.html','Board'],['swap.html','Swap'],['bridge.html','Bridge'],['notes.html','Notes']];
      header.innerHTML='<nav aria-label="Primary"><ul>'+links.map(([href,label])=>'<li><a href="'+href+'"'+(route===href?' aria-current="page"':'')+'>'+label+'</a></li>').join('')+'</ul><button type="button" data-testid="connect-btn" id="connect-btn">Connect wallet</button><span id="wallet-status" role="status" aria-live="polite"></span></nav>';
      const btn=header.querySelector('#connect-btn');
      btn.addEventListener('click',async()=>{let s=Oscilla.wallet.getState();if(s.connected)Oscilla.wallet.disconnect();else await Oscilla.wallet.connect();updateStatus();});
      function updateStatus(){const s=Oscilla.wallet.getState();const el=header.querySelector('#wallet-status');if(!el)return;if(s.connected)el.textContent=s.short+' on '+s.chainId;else el.textContent='Preview mode — no wallet connected';btn.textContent=s.connected?'Disconnect':'Connect wallet';}
      updateStatus();
      Oscilla.onWalletChange=updateStatus;
    }
  };
  Oscilla.game=Oscilla.game||{initBoard(){},applyMove(){},undo(){},restart(){}};
  Oscilla.swap=Oscilla.swap||{quoteBudget(){},submitSwap(){}};
  Oscilla.bridge=Oscilla.bridge||{quoteDeposit(){},submitDeposit(){}};
})();