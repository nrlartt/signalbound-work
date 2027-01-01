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
document.addEventListener('DOMContentLoaded',function(){
  const byId=function(id){return document.getElementById(id);};
  const textInput=byId('text-input');
  const hexInput=byId('hex-input');
  const byteLength=byId('byte-length');
  const convertStatus=byId('convert-status');
  const uintInput=byId('uint-input');
  const uintWord=byId('uint-word');
  const uintError=byId('uint-error');
  const addressInput=byId('address-input');
  const addressWord=byId('address-word');
  const addressError=byId('address-error');
  const validateInput=byId('validate-address-input');
  const validity=byId('address-validity');
  const blockNumber=byId('block-number');
  const blockStatus=byId('block-status');

  function setStatus(el,message){el.textContent=message;}

  byId('encode-button').addEventListener('click',function(){
    try{
      let result=textToHex(textInput.value);
      hexInput.value=result.hex;
      byteLength.textContent=String(result.byteLength);
      setStatus(convertStatus,'Encoded '+result.byteLength+' bytes.');
    }catch(e){setStatus(convertStatus,e.message);}
  });
  byId('decode-button').addEventListener('click',function(){
    try{
      const result=hexToText(hexInput.value);
      textInput.value=result.text;
      byteLength.textContent=String(result.byteLength);
      setStatus(convertStatus,'Decoded '+result.byteLength+' bytes.');
    }catch(e){setStatus(convertStatus,e.message);}
  });

  byId('pad-uint-button').addEventListener('click',function(){
    try{
      uintWord.textContent=padUint256(uintInput.value);
      uintError.textContent='';
    }catch(e){uintWord.textContent='';uintError.textContent=e.message;}
  });
  byId('pad-address-button').addEventListener('click',function(){
    try{
      addressWord.textContent=padAddress(addressInput.value);
      addressError.textContent='';
    }catch(e){addressWord.textContent='';addressError.textContent=e.message;}
  });

  byId('validate-address-button').addEventListener('click',function(){
    let value=validateInput.value.trim();
    if(isValidAddress(value)){validity.textContent='Valid Ethereum address.';}else{validity.textContent='Invalid address: expected 0x plus 40 hex characters.';}
  });
  byId('copy-address-button').addEventListener('click',function(){
    const value=validateInput.value.trim();
    if(!isValidAddress(value)){validity.textContent='Nothing valid to copy.';return;}
    const done=function(){validity.textContent='Copied address.';};
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(value).then(done).catch(function(){fallbackCopy(value,done);});
    }else{fallbackCopy(value,done);}
  });
  function fallbackCopy(value,done){
    const area=document.createElement('textarea');
    area.value=value;
    document.body.appendChild(area);
    area.select();
    try{document.execCommand('copy');done();}catch(e){validity.textContent='Copy failed.';}
    document.body.removeChild(area);
  }

  async function loadBlock(){
    blockNumber.textContent='Loading...';
    blockStatus.textContent='Loading latest block...';
    try{
      const response=await fetch('https://ethereum-sepolia-rpc.publicnode.com',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_blockNumber',params:[]})});
      if(!response.ok) throw new Error('HTTP '+response.status);
      const data=await response.json();
      if(data.error) throw new Error(data.error.message||'RPC error');
      blockNumber.textContent=data.result;
      blockStatus.textContent='Live Sepolia block loaded.';
    }catch(e){
      blockNumber.textContent='Unavailable';
      blockStatus.textContent='Offline fallback: '+e.message+'. Retry to try again.';
    }
  }
  byId('retry-block-button').addEventListener('click',loadBlock);
  loadBlock();
});
