(function(){
  'use strict';
  const L1_BRIDGE='0xea58fca6849d79ead1f26608855c2d6407d54ce2';
  const L2_RPC='https://sepolia.unichain.org';
  const SEPOLIA_RPC='https://ethereum-sepolia-rpc.publicnode.com';
  const MIN_GAS=200000;
  const BRIDGES_KEY='gather.bridges';
  const MIN_AMOUNT=100000000000000n;
  const RESERVE=2000000000000000n;
  function G(){return window.GatherKit;}
  function q(id){return document.getElementById(id);}
  function status(msg){const el=q('bridge-status');if(el)el.textContent=msg;}
  function storage(){try{return window.localStorage;}catch(e){return null;}}
  function pad(x){return G().padWord(x);}
  function toWei(s){
    if(!/^\d+(\.\d+)?$/.test(s))return null;
    const parts=s.split('.');
    let frac=parts[1]||'';
    if(frac.length>18)return null;
    frac=frac.padEnd(18,'0');
    return BigInt(parts[0]+frac);
  }
  function validAddress(a){return /^0x[0-9a-fA-F]{40}$/.test(String(a||'').trim());}
  function encodeBridge(to){
    return '0xe11013dd'+pad(to).slice(2)+pad(MIN_GAS).slice(2)+pad(96).slice(2)+pad(0).slice(2);
  }
  async function account(){
    try{const a=await G().request('eth_accounts');return a&&a[0]?a[0]:null;}catch(e){return null;}
  }
  async function refreshBalances(){
    let acc=await account();
    let recipientInput=q('recipient-address');
    let recipient=recipientInput?recipientInput.value.trim():'';
    const sepEl=q('sepolia-balance');
    const uniEl=q('unichain-balance');
    if(acc){
      try{
        let bal=await G().request('eth_getBalance',[acc,'latest']);
        if(sepEl)sepEl.textContent='Sepolia ETH: '+G().formatWei(bal);
      }catch(e){if(sepEl)sepEl.textContent='Sepolia ETH: unavailable';}
    }else{
      if(sepEl)sepEl.textContent='Sepolia ETH: connect wallet to see balance';
    }
    if(validAddress(recipient)){
      try{
        let bal=await G().rpcCall(L2_RPC,'eth_getBalance',[recipient,'latest']);
        if(uniEl)uniEl.textContent='Unichain Sepolia ETH: '+G().formatWei(bal);
      }catch(e){if(uniEl)uniEl.textContent='Unichain Sepolia ETH: unavailable';}
    }else if(uniEl){uniEl.textContent='Unichain Sepolia ETH: -';}
  }
  async function addUnichain(){
    try{
      await G().request('wallet_addEthereumChain',[{chainId:'0x515',chainName:'Unichain Sepolia',rpcUrls:[L2_RPC],nativeCurrency:{name:'ETH',symbol:'ETH',decimals:18}}]);
      status('Unichain Sepolia added.');
    }catch(e){status(e&&e.message?e.message:'Could not add Unichain Sepolia.');}
  }
  async function bridge(){
    const recipientInput=q('recipient-address');
    const amountInput=q('bridge-amount');
    let recipient=recipientInput?recipientInput.value.trim():'';
    let amount=toWei(amountInput?amountInput.value.trim():'');
    if(!validAddress(recipient)){status('Enter a valid recipient address.');return;}
    if(amount===null||amount<MIN_AMOUNT){status('Amount must be at least 0.0001 ETH.');return;}
    const acc=await account();
    if(!acc){status('Connect a wallet first.');return;}
    let bal;
    try{bal=BigInt(await G().request('eth_getBalance',[acc,'latest']));}catch(e){status('Could not read Sepolia balance.');return;}
    if(amount>bal-RESERVE){status('Amount must be up to balance minus 0.002 ETH.');return;}
    const calldata=encodeBridge(recipient);
    const review=q('write-summary');
    if(review)review.innerHTML='<p>Bridge: '+L1_BRIDGE+'</p><p>Selector: 0xe11013dd</p><p>Recipient: '+recipient+'</p><p>Min gas limit: '+MIN_GAS+'</p><p>Value: '+G().formatWei(amount)+' ETH</p><details open><summary>Calldata</summary><code>'+calldata+'</code></details>';
    try{
      const hash=await G().request('eth_sendTransaction',[{from:acc,to:L1_BRIDGE,data:calldata,value:'0x'+amount.toString(16)}]);
      let hashEl=q('bridge-hash');if(hashEl)hashEl.textContent='Transaction hash: '+hash;
      status('Submitted '+hash);
      const receipt=await G().waitForReceipt(hash);
      if(receipt){
        status('Confirmed in block '+parseInt(receipt.blockNumber,16));
        const s=storage();
        if(s){
          let list=[];try{list=JSON.parse(s.getItem(BRIDGES_KEY)||'[]');}catch(e){list=[];}
          list.push({hash,recipient,amount:G().formatWei(amount),time:Date.now()});
          s.setItem(BRIDGES_KEY,JSON.stringify(list));
        }
        refreshBalances();
      }
    }catch(e){status(e&&e.message?e.message:'Bridge failed.');}
  }
  function copyHash(){
    const hashEl=q('bridge-hash');
    const text=((hashEl&&hashEl.textContent)||'').replace(/^Transaction hash:\s*/,'').trim();
    if(!text||text==='-')return;
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(()=>status('Copied hash.')).catch(()=>{});return;}
    }catch(e){}
    try{
      const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.left='-9999px';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);status('Copied hash.');
    }catch(e){status('Copy failed.');}
  }
  function bind(){
    const bridgeBtn=q('bridge-btn');if(bridgeBtn)bridgeBtn.addEventListener('click',bridge);
    const addBtn=q('add-unichain');if(addBtn)addBtn.addEventListener('click',addUnichain);
    const copyBtn=q('copy-hash');if(copyBtn)copyBtn.addEventListener('click',copyHash);
    const recipient=q('recipient-address');
    if(recipient){
      account().then(a=>{if(a&&!recipient.value)recipient.value=a;refreshBalances();}).catch(()=>{refreshBalances();});
      recipient.addEventListener('input',refreshBalances);
    } else {
      refreshBalances();
    }
    const amount=q('bridge-amount');if(amount)amount.addEventListener('input',()=>{});
    if(!window.ethereum&&G()&&G().providers&&G().providers.length===0){status('No wallet found. Read-only Sepolia available.');}
    if(typeof fetch!=='function'){status('Browser features unavailable.');}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();
