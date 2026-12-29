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
  var D = window.SilverData || {};
  var keys = (D.storageKeys || {});
  var chain = D.chain || { id:11155111, rpcUrl:'https://ethereum-sepolia-rpc.publicnode.com', rpcTimeoutMs:8000 };
  var weth = D.weth || { address:'0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14', depositSelector:'0xd0e30db0', balanceOfSelector:'0x70a08231' };

  function storageAvailable(){ try { var t='__sp_test__'; localStorage.setItem(t,t); localStorage.removeItem(t); return true; } catch(e){ return false; } }
  function getItem(key, fallback){ if(!storageAvailable()) return fallback; try { var v=localStorage.getItem(key); return v===null ? fallback : v; } catch(e){ return fallback; } }
  function setItem(key, value){ if(!storageAvailable()) return false; try { localStorage.setItem(key,value); return true; } catch(e){ return false; } }
  function removeItem(key){ if(!storageAvailable()) return false; try { localStorage.removeItem(key); return true; } catch(e){ return false; } }
  function getJSON(key, fallback){ var raw=getItem(key,null); if(raw===null) return fallback; try { return JSON.parse(raw); } catch(e){ return fallback; } }
  function setJSON(key, value){ return setItem(key, JSON.stringify(value)); }

  var providers = [];
  var selectedProvider = null;
  window.addEventListener('eip6963:announceProvider', function(e){ if(e && e.detail && e.detail.provider){ providers.push(e.detail); } });
  try { window.dispatchEvent(new Event('eip6963:requestProvider')); } catch(e){}

  function discoverProviders(){ return providers.slice(); }
  function getProvider(){ if(selectedProvider) return selectedProvider; if(providers.length) return providers[0].provider; return window.ethereum || null; }
  function setSelectedProvider(provider){ selectedProvider = provider; }
  function request(method, params){ var p=getProvider(); if(!p || !p.request) throw new Error('No wallet provider available'); return p.request({ method:method, params:params||[] }); }
  async function connectWallet(){ var accounts = await request('eth_requestAccounts', []); return accounts && accounts[0] ? accounts[0] : null; }
  async function getAccounts(){ return request('eth_accounts', []); }
  async function getChainId(){ return request('eth_chainId', []); }
  async function ensureSepolia(){ var id = await getChainId(); if(parseInt(id,16)===chain.id) return true; try { await request('wallet_switchEthereumChain', [{ chainId:'0x'+chain.id.toString(16) }]); return true; } catch(e){ if(e && e.code===4902){ await request('wallet_addEthereumChain', [{ chainId:'0x'+chain.id.toString(16), chainName:'Sepolia', nativeCurrency:{name:'Sepolia ETH',symbol:'ETH',decimals:18}, rpcUrls:[chain.rpcUrl], blockExplorerUrls:['https://sepolia.etherscan.io'] }]); return true; } throw e; } }
  function disconnectWallet(){ removeItem(keys.wallet); selectedProvider=null; }

  async function rpcCall(method, params){ var controller = new AbortController(); var timer = setTimeout(function(){ controller.abort(); }, chain.rpcTimeoutMs || 8000); try { var res = await fetch(chain.rpcUrl, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({jsonrpc:'2.0',id:1,method:method,params:params||[]}), signal:controller.signal }); if(!res.ok) throw new Error('RPC HTTP '+res.status); var json = await res.json(); if(json.error) throw new Error(json.error.message || 'RPC error'); return json.result; } finally { clearTimeout(timer); } }
  async function getEthBalance(address){ var hex = await rpcCall('eth_getBalance', [address,'latest']); return hex; }
  async function getWethBalance(address){ var data = weth.balanceOfSelector + address.slice(2).padStart(64,'0'); var hex = await rpcCall('eth_call', [{to:weth.address,data:data},'latest']); return hex; }
  async function personalSign(message, address){ var hex = '0x'+Array.from(new TextEncoder().encode(message)).map(function(b){ return b.toString(16).padStart(2,'0'); }).join(''); return request('personal_sign', [hex, address]); }
  async function wrapEth(valueWei){ return request('eth_sendTransaction', [{ from:(await getAccounts())[0], to:weth.address, value:'0x'+BigInt(valueWei).toString(16), data:weth.depositSelector }]); }
  function pollReceipt(txHash, onResult, interval){ interval = interval || 4000; var timer = setTimeout(async function(){ try { var receipt = await rpcCall('eth_getTransactionReceipt', [txHash]); if(receipt){ onResult(null, receipt); return; } pollReceipt(txHash, onResult, interval); } catch(e){ onResult(e, null); } }, interval); return function(){ clearTimeout(timer); }; }

  function renderNav(root){ if(!root) return; var page = (location.pathname.split('/').pop() || 'index.html'); root.innerHTML = ''; (D.pages || []).forEach(function(p){ var a=document.createElement('a'); a.href=p.href; a.textContent=p.label; if(p.href===page) a.setAttribute('aria-current','page'); root.appendChild(a); }); }
  function printInventory(){ window.print(); }
  function exportState(){ return JSON.stringify({ plates:getJSON(keys.plates, D.plates || []), conservation:getJSON(keys.conservation, D.conservationSessions || []), membership:getJSON(keys.membership, {}), wallet:getJSON(keys.wallet, {}) }, null, 2); }
  function importState(text){ var parsed = JSON.parse(text); if(!parsed || typeof parsed!=='object') throw new Error('Invalid JSON'); if(Array.isArray(parsed.plates)) setJSON(keys.plates, parsed.plates); if(Array.isArray(parsed.conservation)) setJSON(keys.conservation, parsed.conservation); if(parsed.membership && typeof parsed.membership==='object') setJSON(keys.membership, parsed.membership); if(parsed.wallet && typeof parsed.wallet==='object') setJSON(keys.wallet, parsed.wallet); return true; }

  document.addEventListener('DOMContentLoaded', function(){ var nav=document.getElementById('site-nav'); if(nav) renderNav(nav); });

  window.SilverGuild = {
    storageAvailable:storageAvailable, getItem:getItem, setItem:setItem, removeItem:removeItem, getJSON:getJSON, setJSON:setJSON,
    discoverProviders:discoverProviders, getProvider:getProvider, setSelectedProvider:setSelectedProvider, request:request,
    connectWallet:connectWallet, getAccounts:getAccounts, getChainId:getChainId, ensureSepolia:ensureSepolia, disconnectWallet:disconnectWallet,
    rpcCall:rpcCall, getEthBalance:getEthBalance, getWethBalance:getWethBalance, personalSign:personalSign, wrapEth:wrapEth, pollReceipt:pollReceipt,
    renderNav:renderNav, printInventory:printInventory, exportState:exportState, importState:importState
  };
})();
