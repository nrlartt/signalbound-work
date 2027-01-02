const RPC='https://ethereum-sepolia-rpc.publicnode.com';
function rpcCall(method,params){
  return fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})
    .then(r=>{if(!r.ok) throw new Error('HTTP '+r.status);return r.json();})
    .then(j=>{if(j.error) throw new Error(j.error.message||'RPC error');return j.result;});
}
function setConverterFromWei(wei,source){
  if(source!=='wei') document.getElementById('weiInput').value=wei.toString();
  if(source!=='gwei') document.getElementById('gweiInput').value=formatGweiFromWei(wei);
  if(source!=='eth') document.getElementById('ethInput').value=formatEthFromWei(wei);
}
function updateHex(){
  const hex=document.getElementById('hexInput').value;
  let text=document.getElementById('textInput').value;
  let status=document.getElementById('hexStatus');
  try{
    const decoded=hexToUtf8(hex);
    if(decoded!==null && text!==decoded) document.getElementById('textInput').value=decoded;
    document.getElementById('byteCount').textContent='Bytes: '+byteCount(decoded===null?text:decoded);
    status.textContent='';
  }catch(e){status.textContent='Invalid hex input.';}
}
function updateText(){
  const text=document.getElementById('textInput').value;
  document.getElementById('hexInput').value=utf8ToHex(text);
  document.getElementById('byteCount').textContent='Bytes: '+byteCount(text);
  document.getElementById('hexStatus').textContent='';
}
function updateGas(){
  const result=gasBudgetEth(document.getElementById('gasLimitInput').value,document.getElementById('maxFeeInput').value);
  let status=document.getElementById('gasStatus');
  if(result===null){status.textContent='Enter a valid gas limit and max fee.';return;}
  document.getElementById('gasResult').textContent='ETH: '+formatEthFromWei(result*1000000000000000000n);
  status.textContent='';
}
function loadLive(){
  const status=document.getElementById('liveStatus');
  status.textContent='Loading Sepolia data...';
  document.getElementById('blockNumber').textContent='Block: loading';
  document.getElementById('gasPrice').textContent='Gas price: loading';
  Promise.all([rpcCall('eth_blockNumber',[]),rpcCall('eth_gasPrice',[])])
    .then(([block,gas])=>{
      document.getElementById('blockNumber').textContent='Block: '+parseInt(block,16);
      document.getElementById('gasPrice').textContent='Gas price: '+parseInt(gas,16)+' wei';
      status.textContent='Sepolia data loaded.';
    })
    .catch(err=>{
      document.getElementById('blockNumber').textContent='Block: unavailable';
      document.getElementById('gasPrice').textContent='Gas price: unavailable';
      status.textContent='Sepolia read failed: '+err.message+'. Showing offline fallback values.';
    });
}
document.addEventListener('DOMContentLoaded',()=>{
  const wei=document.getElementById('weiInput');
  const gwei=document.getElementById('gweiInput');
  const eth=document.getElementById('ethInput');
  wei.addEventListener('input',()=>{let v=parseDecimalToWei(wei.value,0);if(v!==null){setConverterFromWei(v,'wei');document.getElementById('converterStatus').textContent='';}else document.getElementById('converterStatus').textContent='Enter a whole number of wei.';});
  gwei.addEventListener('input',()=>{let v=parseDecimalToWei(gwei.value,9);if(v!==null){setConverterFromWei(v,'gwei');document.getElementById('converterStatus').textContent='';}else document.getElementById('converterStatus').textContent='Gwei supports up to 9 decimal places.';});
  eth.addEventListener('input',()=>{const v=parseDecimalToWei(eth.value,18);if(v!==null){setConverterFromWei(v,'eth');document.getElementById('converterStatus').textContent='';}else document.getElementById('converterStatus').textContent='ETH supports up to 18 decimal places.';});
  document.getElementById('hexInput').addEventListener('input',updateHex);
  document.getElementById('textInput').addEventListener('input',updateText);
  document.getElementById('gasLimitInput').addEventListener('input',updateGas);
  document.getElementById('maxFeeInput').addEventListener('input',updateGas);
  document.getElementById('refreshLive').addEventListener('click',loadLive);
  loadLive();
});
