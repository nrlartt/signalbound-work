function textToHex(text){
  let bytes=new TextEncoder().encode(text);
  let hex='0x';
  for(const byte of bytes) hex+=byte.toString(16).padStart(2,'0');
  return {hex,byteLength:bytes.length};
}
function hexToText(hex){
  const clean=hex.trim().toLowerCase();
  if(!clean.startsWith('0x')) throw new Error('Hex must start with 0x');
  const body=clean.slice(2);
  if(body.length%2!==0) throw new Error('Hex byte length must be even');
  if(!/^[0-9a-f]*$/.test(body)) throw new Error('Invalid hex characters');
  const bytes=new Uint8Array(body.length/2);
  for(let i=0;i<body.length;i+=2) bytes[i/2]=parseInt(body.slice(i,i+2),16);
  return {text:new TextDecoder().decode(bytes),byteLength:bytes.length};
}
function padUint256(value){
  let n;
  try{n=BigInt(value.trim());}catch(e){throw new Error('Invalid uint256 decimal');}
  if(n<0n) throw new Error('uint256 cannot be negative');
  const max=(1n<<256n)-1n;
  if(n>max) throw new Error('uint256 out of range');
  return '0x'+n.toString(16).padStart(64,'0');
}
function padAddress(address){
  const value=address.trim();
  if(!/^0x[0-9a-fA-F]{40}$/.test(value)) throw new Error('Invalid Ethereum address');
  return '0x'+value.slice(2).toLowerCase().padStart(64,'0');
}
function isValidAddress(address){
  return /^0x[0-9a-fA-F]{40}$/.test(address.trim());
}
if(typeof module!=='undefined') module.exports={textToHex,hexToText,padUint256,padAddress,isValidAddress};
