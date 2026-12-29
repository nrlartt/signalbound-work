(function(){
  'use strict';
  const WETH='0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  const USDC='0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';
  const QUOTER='0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3';
  const ROUTER='0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E';
  const POOL='0x6cE0896eAE6D4BD668fDe41BB784548fb8F59b50';
  const FEE=3000;
  const RPC='https://ethereum-sepolia-rpc.publicnode.com';
  const CAP_KEY='gather.sharecap';
  const SWAPS_KEY='gather.swaps';
  let checked=null;
  function G(){return window.GatherKit;}
  function q(id){return document.getElementById(id);}
  function status(msg){let el=q('swap-status');if(el)el.textContent=msg;}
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
  function account(){return G().request('eth_accounts').then(a=>a&&a[0]?a[0]:null).catch(()=>null);}
  function chain(){return G().request('eth_chainId').catch(()=>null);}
  function clearCheck(){checked=null;let b=q('swap-btn');if(b)b.disabled=true;status('Check cleared. Check share again.');}
  function encodeQuote(amount){
    return '0xc6a5026a'+pad(WETH).slice(2)+pad(USDC).slice(2)+pad(amount).slice(2)+pad(FEE).slice(2)+pad(0).slice(2);
  }
  function encodeBalance(){return '0x70a08231'+pad(POOL).slice(2);}
  function encodeSwap(amount,recipient,minOut){
    const deadline=BigInt(Math.floor(Date.now()/1000)+300);
    return '0x04e45aaf'+pad(WETH).slice(2)+pad(USDC).slice(2)+pad(FEE).slice(2)+pad(recipient).slice(2)+pad(deadline).slice(2)+pad(amount).slice(2)+pad(minOut).slice(2)+pad(0).slice(2);
  }
  async function checkShare(){
    const amountStr=q('eth-amount').value.trim();
    const amount=toWei(amountStr);
    const slippage=Number(q('slippage-bps').value);
    const cap=Number(q('cap-bps').value);
    if(amount===null||amount<=0n){status('Enter a valid ETH amount.');return;}
    if(!Number.isInteger(slippage)||slippage<0||slippage>10000){status('Slippage must be 0 to 10000 bps.');return;}
    if(!Number.isInteger(cap)||cap<1||cap>2000){status('Cap must be 1 to 2000 bps.');return;}
    let acc=await account();
    if(!acc){status('Connect a wallet first.');return;}
    const balHex=await G().request('eth_getBalance',[acc,'latest']).catch(()=>null);
    if(!balHex){status('Could not read balance.');return;}
    let bal=BigInt(balHex);
    const minReserve=10n**15n*2n; // 0.002 ETH
    const minAmount=10n**14n; // 0.0001 ETH
    if(amount<minAmount||amount>bal-minReserve){status('Amount must be 0.0001 to balance minus 0.002 ETH.');return;}
    try{
      const quoteData=encodeQuote(amount);
      const quoteRes=await G().rpcCall(RPC,'eth_call',[{to:QUOTER,data:quoteData},'latest']);
      const quoted=BigInt('0x'+String(quoteRes).slice(2,66));
      const balData=encodeBalance();
      const poolRes=await G().rpcCall(RPC,'eth_call',[{to:USDC,data:balData},'latest']);
      const poolBal=BigInt(poolRes);
      if(poolBal===0n){checked=null;let b=q('swap-btn');if(b)b.disabled=true;status('Pool holds no USDC.');q('quoted-usdc').textContent='Quoted USDC: '+G().formatUsdc(quoted);q('pool-usdc').textContent='Pool USDC balance: 0';q('share-bps').textContent='Share: -';q('cap-display').textContent='Cap: '+cap+' bps';return;}
      const share=quoted*10000n/poolBal;
      const minOut=quoted*(10000n-BigInt(slippage))/10000n;
      checked={amount,quoted,poolBal,share,cap,minOut,slippage};
      q('quoted-usdc').textContent='Quoted USDC: '+G().formatUsdc(quoted);
      q('pool-usdc').textContent='Pool USDC balance: '+G().formatUsdc(poolBal);
      q('share-bps').textContent='Share: '+share.toString()+' bps';
      q('cap-display').textContent='Cap: '+cap+' bps';
      const pct=Math.min(100,Number(share)/100);
      const capPct=Math.min(100,cap/100);
      const bar=q('share-bar');if(bar)bar.style.width=pct+'%';
      const marker=q('cap-marker');if(marker)marker.style.left=capPct+'%';
      const b=q('swap-btn');
      if(share>BigInt(cap)){if(b)b.disabled=true;status('This quote would take too large a share of the pool\'s USDC.');}
      else{if(b)b.disabled=false;status('Share OK. Ready to swap.');}
      let s=storage();if(s)s.setItem(CAP_KEY,String(cap));
    }catch(e){status(e.message||'Quote failed.');}
  }
  async function swap(){
    if(!checked){status('Check share first.');return;}
    const acc=await account();
    const ch=await chain();
    if(!acc){status('Connect a wallet first.');return;}
    if(ch!=='0xaa36a7'){status('Switch to Sepolia first.');return;}
    const calldata=encodeSwap(checked.amount,acc,checked.minOut);
    const review=q('write-summary');
    if(review)review.innerHTML='<p>Router: '+ROUTER+'</p><p>Selector: 0x04e45aaf</p><p>Value: '+G().formatWei(checked.amount)+' ETH</p><p>amountOutMinimum: '+G().formatUsdc(checked.minOut)+' USDC</p><p>Share: '+checked.share.toString()+' bps</p><details open><summary>Calldata</summary><code>'+calldata+'</code></details>';
    try{
      const hash=await G().request('eth_sendTransaction',[{from:acc,to:ROUTER,data:calldata,value:'0x'+checked.amount.toString(16)}]);
      status('Submitted '+hash);
      const hashEl=q('swap-hash');if(hashEl)hashEl.textContent=hash;
      const receipt=await G().waitForReceipt(hash);
      if(receipt){
        status('Confirmed in block '+parseInt(receipt.blockNumber,16));
        const s=storage();
        if(s){
          let list=[];try{list=JSON.parse(s.getItem(SWAPS_KEY)||'[]');}catch(e){list=[];}
          list.push({hash,amount:G().formatWei(checked.amount),quoted:G().formatUsdc(checked.quoted),share:checked.share.toString(),time:Date.now()});
          s.setItem(SWAPS_KEY,JSON.stringify(list));
        }
        const bal=await G().request('eth_getBalance',[acc,'latest']).catch(()=>null);
        const balEl=q('sep-balance');if(balEl&&bal)balEl.textContent=G().formatWei(bal)+' ETH';
      }
    }catch(e){status(e.message||'Swap failed.');}
  }
  function bind(){
    const check=q('check-share');if(check)check.addEventListener('click',checkShare);
    const swapBtn=q('swap-btn');if(swapBtn)swapBtn.addEventListener('click',swap);
    ['eth-amount','slippage-bps','cap-bps'].forEach(id=>{const el=q(id);if(el)el.addEventListener('input',clearCheck);});
    const saved=storage();
    if(saved){const c=saved.getItem(CAP_KEY);if(c){q('cap-bps').value=c;q('cap-display').textContent='Cap: '+c+' bps';}}
    if(!window.ethereum&&!G().providers.length){status('No wallet found. Read-only Sepolia available.');}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();