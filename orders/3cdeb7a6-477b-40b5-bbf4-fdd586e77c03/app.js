document.addEventListener('DOMContentLoaded',function(){
const rpc='https://ethereum-sepolia-rpc.publicnode.com';
function $(id){return document.getElementById(id);}
$('epochToUtc').addEventListener('click',function(){let r=epochToUtc($('epochInput').value.trim());if(!r.ok){$('epochError').textContent=r.error;$('epochResult').textContent='';}else{$('epochError').textContent='';$('epochResult').textContent=r.iso+' | '+r.local;}});
$('utcToEpoch').addEventListener('click',function(){let r=utcToEpoch($('utcInput').value.trim());if(!r.ok){$('epochError').textContent=r.error;$('epochResult').textContent='';}else{$('epochError').textContent='';$('epochResult').textContent='Epoch: '+r.epoch;}});
$('calcBeacon').addEventListener('click',function(){const r=beacon($('beaconTs').value.trim());if(!r.ok){$('beaconResult').textContent=r.error;}else{$('beaconResult').textContent='Slot '+r.slot+' (epoch '+r.epoch+', slot '+r.slotInEpoch+'/32)';}});
async function loadLive(){const st=$('liveStatus');st.textContent='Loading…';$('liveBlock').textContent='';$('liveTs').textContent='';try{const res=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_getBlockByNumber',params:['latest',false]})});const j=await res.json();if(j.error)throw new Error(j.error.message);const b=j.result;const num=parseInt(b.number,16);const ts=parseInt(b.timestamp,16);st.textContent='Live';$('liveBlock').textContent='Block: '+num;$('liveTs').textContent='Timestamp: '+ts+' ('+new Date(ts*1000).toISOString()+')';}catch(e){st.textContent='Unavailable (offline fallback)';$('liveBlock').textContent='';$('liveTs').textContent='';}}
$('retryLive').addEventListener('click',loadLive);
loadLive();
});