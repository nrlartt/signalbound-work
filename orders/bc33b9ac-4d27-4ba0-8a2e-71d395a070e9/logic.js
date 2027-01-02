function weiToGwei(wei){return wei/1000000000n}
function weiToEth(wei){return wei/1000000000000000000n}
function parseDecimalToWei(value,decimals){
  const trimmed=value.trim();
  if(!/^[0-9]+(\.[0-9]+)?$/.test(trimmed)) return null;
  const parts=trimmed.split('.');
  let whole=parts[0]||'0';
  let frac=parts[1]||'';
  if(frac.length>decimals) return null;
  const padded=frac.padEnd(decimals,'0');
  return BigInt(whole+padded);
}
function formatWei(wei){return wei.toString()}
function formatGweiFromWei(wei){
  let whole=wei/1000000000n;
  let rem=wei%1000000000n;
  let frac=rem.toString().padStart(9,'0').replace(/0+$/,'');
  return frac?whole.toString()+'.'+frac:whole.toString();
}
function formatEthFromWei(wei){
  const whole=wei/1000000000000000000n;
  const rem=wei%1000000000000000000n;
  let frac=rem.toString().padStart(18,'0').replace(/0+$/,'');
  return frac?whole.toString()+'.'+frac:whole.toString();
}
function hexToUtf8(hex){
  const clean=hex.trim().replace(/^0x/i,'');
  if(clean.length%2!==0) return null;
  if(!/^[0-9a-fA-F]*$/.test(clean)) return null;
  let bytes=new Uint8Array(clean.length/2);
  for(let i=0;i<bytes.length;i++) bytes[i]=parseInt(clean.slice(i*2,i*2+2),16);
  return new TextDecoder().decode(bytes);
}
function utf8ToHex(text){
  const bytes=new TextEncoder().encode(text);
  let out='0x';
  for(const b of bytes) out+=b.toString(16).padStart(2,'0');
  return out;
}
function byteCount(text){return new TextEncoder().encode(text).length}
function gasBudgetEth(gasLimit,maxFeeGwei){
  if(!/^[0-9]+$/.test(gasLimit.trim())) return null;
  const wei=parseDecimalToWei(maxFeeGwei,9);
  if(wei===null) return null;
  return (BigInt(gasLimit.trim())*wei)/1000000000000000000n;
}
if(typeof module!=='undefined') module.exports={parseDecimalToWei,formatGweiFromWei,formatEthFromWei,hexToUtf8,utf8ToHex,byteCount,gasBudgetEth};
