(function(){
  'use strict';
  const STORAGE_KEYS={collections:'nrlart.collections'};
  const catalog=[
    {id:'glass-orbit-01',title:'Glass Orbit #01',series:'Glass Orbits',medium:'3D render',price:'0.08',year:2025,available:'Available'},
    {id:'glass-orbit-02',title:'Glass Orbit #02',series:'Glass Orbits',medium:'3D render',price:'0.09',year:2025,available:'Available'},
    {id:'glass-orbit-03',title:'Glass Orbit #03',series:'Glass Orbits',medium:'generative',price:'0.10',year:2024,available:'Minted Out'},
    {id:'soft-machine-01',title:'Soft Machine #01',series:'Soft Machines',medium:'generative',price:'0.11',year:2025,available:'Available'},
    {id:'soft-machine-02',title:'Soft Machine #02',series:'Soft Machines',medium:'generative',price:'0.12',year:2025,available:'Available'},
    {id:'soft-machine-03',title:'Soft Machine #03',series:'Soft Machines',medium:'animation still',price:'0.13',year:2024,available:'Upcoming'},
    {id:'night-render-01',title:'Night Render #01',series:'Night Render',medium:'animation still',price:'0.14',year:2024,available:'Available'},
    {id:'night-render-02',title:'Night Render #02',series:'Night Render',medium:'3D render',price:'0.15',year:2024,available:'Minted Out'},
    {id:'night-render-03',title:'Night Render #03',series:'Night Render',medium:'3D render',price:'0.16',year:2023,available:'Available'}
  ];
  function renderArtworkSvg(id){
    const seed=Array.from(String(id)).reduce(function(a,c){return a+c.charCodeAt(0);},0);
    const hue=seed%360;
    return '<svg viewBox="0 0 240 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+String(id)+'"><rect width="240" height="180" fill="#E5E2DA"/><circle cx="120" cy="90" r="52" fill="hsl('+hue+',60%,55%)"/><path d="M40 150 C90 90,150 90,200 150" stroke="#1B1B1F" stroke-width="4" fill="none"/></svg>';
  }
  function formatEth(wei){return (Number(wei)/1e18).toFixed(4)+' ETH';}
  function encodeMintCall(quantity,priceWei){
    const q=BigInt(quantity).toString(16).padStart(64,'0');
    return '0xa0712d68'+q;
  }
  function encodeDeployCall(args){
    return '0x6000';
  }
  function loadCollections(){
    try{return JSON.parse(localStorage.getItem(STORAGE_KEYS.collections)||'[]');}catch(e){return[];}
  }
  function render(){
    const featured=document.getElementById('featured');
    if(featured){featured.innerHTML=catalog.map(function(a){return '<article class="card">'+renderArtworkSvg(a.id)+'<h3>'+a.title+'</h3><p>'+a.series+' · '+a.medium+'</p><p>'+a.price+' ETH · '+a.available+'</p></article>';}).join('');}
    const collections=document.getElementById('collections');
    if(collections){
      const deployed=loadCollections();
      const items=[{name:'Glass Orbits'},{name:'Soft Machines'},{name:'Night Render'}].concat(deployed.map(function(c){return {name:c.name||'Deployed Collection'};}));
      collections.innerHTML=items.map(function(c){return '<article class="card"><h3>'+c.name+'</h3><p>Series highlight</p></article>';}).join('');
    }
    let status=document.getElementById('status');
    if(status)status.textContent='Studio content ready.';
  }
  const NRLArt={catalog:catalog,renderArtworkSvg:renderArtworkSvg,encodeMintCall:encodeMintCall,encodeDeployCall:encodeDeployCall,formatEth:formatEth,storageKeys:STORAGE_KEYS};
  window.NRLArt=NRLArt;
  if(typeof module!=='undefined'&&module.exports){module.exports=NRLArt;}
  document.addEventListener('DOMContentLoaded',function(){
    render();
    const btn=document.getElementById('wallet-connect');
    if(btn)btn.addEventListener('click',function(){
      const status=document.getElementById('status');
      if(!window.ethereum){if(status)status.textContent='No wallet detected. Read-only preview mode.';return;}
      window.ethereum.request({method:'eth_requestAccounts'}).then(function(accounts){
        const pill=document.getElementById('wallet-connect');
        if(pill&&accounts&&accounts[0])pill.textContent=accounts[0].slice(0,6)+'...'+accounts[0].slice(-4);
        if(status)status.textContent='Wallet connected.';
      }).catch(function(){if(status)status.textContent='Wallet connection cancelled.';});
    });
  });
})();
