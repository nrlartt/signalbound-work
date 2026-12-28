(function(){
  var NS=window.NRLArt=window.NRLArt||{};
  NS.storage={
    get:function(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}},
    set:function(k,v){localStorage.setItem(k,JSON.stringify(v));}
  };
  NS.artworks=[
    {id:'lf-01',title:'Lumen Field 01',series:'Lumen Fields',medium:'3D Render',price:0.08,status:'Available',year:2024},
    {id:'lf-02',title:'Lumen Field 02',series:'Lumen Fields',medium:'3D Render',price:0.09,status:'Available',year:2024},
    {id:'lf-03',title:'Lumen Field 03',series:'Lumen Fields',medium:'3D Render',price:0.1,status:'Sold Out',year:2023},
    {id:'cb-01',title:'Chrome Botanica 01',series:'Chrome Botanica',medium:'3D Render',price:0.12,status:'Available',year:2024},
    {id:'cb-02',title:'Chrome Botanica 02',series:'Chrome Botanica',medium:'3D Render',price:0.13,status:'Coming Soon',year:2025},
    {id:'cb-03',title:'Chrome Botanica 03',series:'Chrome Botanica',medium:'3D Render',price:0.14,status:'Available',year:2024},
    {id:'os-01',title:'Orbital Study 01',series:'Orbital Studies',medium:'3D Render',price:0.07,status:'Available',year:2023},
    {id:'os-02',title:'Orbital Study 02',series:'Orbital Studies',medium:'3D Render',price:0.075,status:'Available',year:2024},
    {id:'os-03',title:'Orbital Study 03',series:'Orbital Studies',medium:'3D Render',price:0.085,status:'Sold Out',year:2023},
    {id:'qm-01',title:'Quiet Machine 01',series:'Quiet Machines',medium:'3D Render',price:0.11,status:'Available',year:2024},
    {id:'qm-02',title:'Quiet Machine 02',series:'Quiet Machines',medium:'3D Render',price:0.115,status:'Coming Soon',year:2025},
    {id:'qm-03',title:'Quiet Machine 03',series:'Quiet Machines',medium:'3D Render',price:0.125,status:'Available',year:2024}
  ];
  NS.series=['Lumen Fields','Chrome Botanica','Orbital Studies','Quiet Machines'];

  function word(value){return BigInt(value).toString(16).padStart(64,'0');}
  NS.abi={
    word:word,
    hexToBigInt:function(hex){return BigInt('0x'+String(hex||'').replace(/^0x/i,''));},
    encodeUint256:function(value){return '0x'+word(value);},
    decodeUint256:function(hex){return NS.abi.hexToBigInt(hex);},
    encodeString:function(value){
      var bytes=new TextEncoder().encode(String(value||''));
      var offset=word(32);
      var length=word(bytes.length);
      var padded=new Uint8Array(Math.ceil(bytes.length/32)*32);
      padded.set(bytes);
      var body='';
      for(var i=0;i<padded.length;i+=32){
        var chunk=padded.slice(i,i+32);
        var hex='';
        for(var j=0;j<chunk.length;j++){hex+=chunk[j].toString(16).padStart(2,'0');}
        body+=hex.padEnd(64,'0');
      }
      return '0x'+offset+length+body;
    },
    decodeString:function(hex){
      var clean=String(hex||'').replace(/^0x/i,'');
      var offset=Number(NS.abi.hexToBigInt('0x'+clean.slice(0,64)));
      var length=Number(NS.abi.hexToBigInt('0x'+clean.slice(offset*2,offset*2+64)));
      var bytes=[];
      for(var i=0;i<length;i++){
        bytes.push(parseInt(clean.slice((offset+32)*2+i*2,(offset+32)*2+i*2+2),16));
      }
      return new TextDecoder().decode(new Uint8Array(bytes));
    }
  };

  function setWalletStatus(msg){
    var el=document.getElementById('wallet-status');
    if(el){el.textContent=msg;}
  }

  NS.wallet={
    has:function(){return !!window.ethereum;},
    connect:function(){
      if(!window.ethereum){setWalletStatus('No wallet detected. Preview mode remains active.');return Promise.resolve(null);}
      setWalletStatus('Connecting wallet...');
      return window.ethereum.request({method:'eth_requestAccounts',params:[]}).then(function(accounts){
        var account=accounts&&accounts[0]?String(accounts[0]):'';
        if(account){setWalletStatus('Connected: '+account.slice(0,6)+'...'+account.slice(-4));}
        else{setWalletStatus('No account returned. Preview mode remains active.');}
        return account||null;
      }).catch(function(err){
        setWalletStatus('Wallet connection failed: '+(err&&err.message?err.message:'request failed'));
        return null;
      });
    },
    chainId:function(){
      if(!window.ethereum){return Promise.resolve(null);}
      return window.ethereum.request({method:'eth_chainId',params:[]});
    },
    switchChain:function(chainId){
      if(!window.ethereum){return Promise.resolve(false);}
      return window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:chainId}]}).then(function(){return true;}).catch(function(err){
        if(err&&err.code===4902){
          var params=chainId==='0x1'?[{chainId:'0x1',chainName:'Ethereum Mainnet',rpcUrls:['https://ethereum-rpc.publicnode.com'],nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18}}]:[{chainId:'0xaa36a7',chainName:'Sepolia',rpcUrls:['https://ethereum-sepolia-rpc.publicnode.com'],nativeCurrency:{name:'Sepolia Ether',symbol:'ETH',decimals:18}}];
          return window.ethereum.request({method:'wallet_addEthereumChain',params:params}).then(function(){return true;}).catch(function(){return false;});
        }
        return false;
      });
    },
    listen:function(){
      if(!window.ethereum||!window.ethereum.on){return;}
      window.ethereum.on('accountsChanged',function(accounts){
        var account=accounts&&accounts[0]?String(accounts[0]):'';
        setWalletStatus(account?'Connected: '+account.slice(0,6)+'...'+account.slice(-4):'Wallet disconnected. Preview mode remains active.');
      });
      window.ethereum.on('chainChanged',function(){window.location.reload();});
    }
  };

  NS.renderFeatured=function(){
    var f=document.getElementById('featured');
    if(!f){return;}
    f.innerHTML='';
    NS.artworks.slice(0,4).forEach(function(a){
      var d=document.createElement('div');
      d.className='art';
      d.textContent=a.title;
      d.setAttribute('aria-label',a.title);
      f.appendChild(d);
    });
  };

  NS.renderSeries=function(){
    var s=document.getElementById('series');
    if(!s){return;}
    s.innerHTML='';
    NS.series.forEach(function(name){
      var c=document.createElement('div');
      c.className='card';
      var h=document.createElement('h3');
      h.textContent=name;
      var p=document.createElement('p');
      p.textContent='Series';
      c.appendChild(h);
      c.appendChild(p);
      s.appendChild(c);
    });
    var deployed=NS.storage.get('nrlart.collections')||[];
    deployed.forEach(function(c){
      var card=document.createElement('div');
      card.className='card';
      var h=document.createElement('h3');
      h.textContent=c&&c.name?c.name:'Deployed Collection';
      var p=document.createElement('p');
      p.textContent='Deployed collection';
      card.appendChild(h);
      card.appendChild(p);
      s.appendChild(card);
    });
  };

  function formatEth(n){
    var v=Math.round((Number(n)+Number.EPSILON)*100000000)/100000000;
    if(!isFinite(v)){v=0;}
    var s=v.toFixed(8).replace(/\.0+$/,'').replace(/(\.\d*?)0+$/,'$1');
    if(s===''){s='0';}
    return s;
  }

  function getMintCollections(){
    var base=[
      {id:'lumen-fields',name:'Lumen Fields',price:0.08,remaining:42,max:100,contract:''},
      {id:'chrome-botanica',name:'Chrome Botanica',price:0.12,remaining:28,max:100,contract:''},
      {id:'orbital-studies',name:'Orbital Studies',price:0.07,remaining:15,max:100,contract:''},
      {id:'quiet-machines',name:'Quiet Machines',price:0.11,remaining:60,max:100,contract:''}
    ];
    var deployed=NS.storage.get('nrlart.collections')||[];
    deployed.forEach(function(c){
      if(c&&c.name){
        base.push({
          id:'dep-'+String(c.contractAddress||c.name).toLowerCase().replace(/[^a-z0-9]+/g,'-'),
          name:String(c.name),
          price:parseFloat(c.price)||0,
          remaining:parseInt(c.maxSupply,10)||0,
          max:parseInt(c.maxSupply,10)||0,
          contract:c.contractAddress?String(c.contractAddress):'',
          deployed:true
        });
      }
    });
    return base;
  }

  function populateMintCollections(){
    var sel=document.getElementById('mint-collection');
    if(!sel){return;}
    var current=sel.value;
    var cols=getMintCollections();
    sel.innerHTML='';
    cols.forEach(function(c){
      var opt=document.createElement('option');
      opt.value=c.id;
      opt.textContent=c.name+(c.deployed?' (Deployed)':'');
      sel.appendChild(opt);
    });
    var params=new URLSearchParams(window.location.search||'');
    var wanted=params.get('collection')||params.get('id')||current;
    if(wanted){
      var found=false;
      for(var i=0;i<sel.options.length;i++){if(sel.options[i].value===wanted){sel.value=wanted;found=true;break;}}
      if(!found){
        var slug=String(wanted).replace(/-\d+$/,'');
        var map={lf:'lumen-fields',cb:'chrome-botanica',os:'orbital-studies',qm:'quiet-machines'};
        var mapped=map[slug];
        if(mapped){
          for(var j=0;j<sel.options.length;j++){if(sel.options[j].value===mapped){sel.value=mapped;break;}}
        }
      }
    }
  }

  function renderMintPreview(){
    var sel=document.getElementById('mint-collection');
    var qtyEl=document.getElementById('mint-qty');
    var totalEl=document.getElementById('mint-total');
    var callEl=document.getElementById('mint-call');
    var feedback=document.getElementById('mint-feedback');
    if(!sel||!qtyEl||!totalEl||!callEl){return;}
    var cols=getMintCollections();
    var col=null;
    for(var i=0;i<cols.length;i++){if(cols[i].id===sel.value){col=cols[i];break;}}
    if(!col){col=cols[0];}
    var qty=parseInt(qtyEl.value,10);
    if(!isFinite(qty)||qty<1){qty=1;}
    if(qty>9999){qty=9999;}
    var total=col.price*qty;
    var totalStr=formatEth(total);
    totalEl.textContent='Total: '+totalStr+' ETH';
    var selector='0xa0712d68';
    var calldata=selector+word(qty);
    var hasWallet=NS.wallet&&NS.wallet.has();
    var suffix=hasWallet?'':' (preview only)';
    callEl.textContent='Call preview: mint(uint256) selector '+selector+' | data: '+calldata+' | quantity: '+qty+' | value: '+totalStr+' ETH'+suffix;
    if(feedback&&!feedback.dataset.busy){
      feedback.textContent=hasWallet?'Ready to mint. Confirm in your wallet to send the transaction.':'Preview mode — no transaction sent. Connect a wallet to mint.';
      feedback.className='status-region';
    }
  }

  function pollReceipt(hash,feedback){
    if(!window.ethereum){return;}
    var attempts=0;
    function check(){
      attempts++;
      window.ethereum.request({method:'eth_getTransactionReceipt',params:[hash]}).then(function(receipt){
        if(!receipt){
          if(attempts>60){feedback.textContent='Transaction still pending: '+hash+' (stopped polling after 60 attempts).';feedback.dataset.busy='';return;}
          feedback.textContent='Transaction pending: '+hash+' (checking...)';
          setTimeout(check,3000);
          return;
        }
        var status=String(receipt.status||'');
        if(status==='0x1'||status==='1'){
          feedback.textContent='Mint confirmed: '+hash;
          feedback.className='status-region';
        }else{
          feedback.textContent='Transaction reverted: '+hash;
          feedback.className='status-region error';
        }
        feedback.dataset.busy='';
      }).catch(function(err){
        feedback.textContent='Receipt check failed: '+(err&&err.message?err.message:'error')+'. You can retry.';
        feedback.className='status-region error';
        feedback.dataset.busy='';
      });
    }
    setTimeout(check,2000);
  }

  function handleMint(){
    var btn=document.getElementById('mint-btn');
    if(!btn){return;}
    btn.addEventListener('click',function(){
      var feedback=document.getElementById('mint-feedback');
      var sel=document.getElementById('mint-collection');
      var qtyEl=document.getElementById('mint-qty');
      var cols=getMintCollections();
      var col=null;
      for(var i=0;i<cols.length;i++){if(cols[i].id===(sel?sel.value:'')){col=cols[i];break;}}
      if(!col){col=cols[0];}
      var qty=parseInt(qtyEl?qtyEl.value:'1',10);
      if(!isFinite(qty)||qty<1){
        if(feedback){feedback.textContent='Enter a quantity of at least 1.';feedback.className='status-region error';feedback.dataset.busy='';}
        return;
      }
      if(col.remaining!==undefined && col.remaining!==null && qty>col.remaining && col.remaining>0){
        if(feedback){feedback.textContent='Only '+col.remaining+' editions remaining for this collection.';feedback.className='status-region error';feedback.dataset.busy='';}
        return;
      }
      renderMintPreview();
      if(!window.ethereum){
        if(feedback){feedback.textContent='Preview mode — no wallet detected. Encoded mint call is shown above; no transaction sent.';feedback.className='status-region';feedback.dataset.busy='';}
        return;
      }
      var total=col.price*qty;
      var totalWei=BigInt(Math.round(total*1000000000000000000));
      var calldata='0xa0712d68'+word(qty);
      var valueHex='0x'+totalWei.toString(16);
      if(feedback){feedback.textContent='Requesting wallet accounts...';feedback.className='status-region';feedback.dataset.busy='1';}
      window.ethereum.request({method:'eth_requestAccounts',params:[]}).then(function(accounts){
        var from=accounts&&accounts[0]?accounts[0]:'';
        if(!from){throw new Error('No account selected.');}
        if(feedback){feedback.textContent='Sending mint transaction...';}
        var tx={from:from,data:calldata,value:valueHex};
        if(col.contract){tx.to=col.contract;}
        if(!tx.to){
          if(feedback){feedback.textContent='Preview mode — no deployed contract address is configured for this collection. Encoded mint call is shown above.';feedback.className='status-region';feedback.dataset.busy='';}
          return null;
        }
        return window.ethereum.request({method:'eth_sendTransaction',params:[tx]});
      }).then(function(hash){
        if(!hash){return;}
        if(feedback){feedback.textContent='Transaction pending: '+hash;feedback.className='status-region';}
        pollReceipt(hash,feedback);
      }).catch(function(err){
        if(feedback){feedback.textContent='Mint failed: '+(err&&err.message?err.message:'transaction rejected')+'.';feedback.className='status-region error';feedback.dataset.busy='';}
      });
    });
  }

  function initMintPage(){
    populateMintCollections();
    renderMintPreview();
    var sel=document.getElementById('mint-collection');
    var qtyEl=document.getElementById('mint-qty');
    if(sel){
      sel.addEventListener('change',function(){renderMintPreview();});
    }
    if(qtyEl){
      qtyEl.addEventListener('input',function(){renderMintPreview();});
      qtyEl.addEventListener('change',function(){renderMintPreview();});
    }
    handleMint();
  }

  function handleLookup(){
    var form=document.getElementById('lookup-form');
    if(!form){return;}
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var contractEl=document.getElementById('lookup-contract');
      var tokenEl=document.getElementById('lookup-token');
      var result=document.getElementById('lookup-result');
      var contract=contractEl?contractEl.value.trim():'';
      var tokenId=tokenEl?tokenEl.value.trim():'';
      if(!contract||!tokenId){
        if(result){result.textContent='Please enter both a contract address and a token ID.';result.className='status-region error';}
        return;
      }
      var key=contract.toLowerCase()+':'+tokenId;
      var records=null;
      try{records=JSON.parse(localStorage.getItem('nrlart.records')||'null');}catch(err){records=null;}
      var rec=records&&records[key]?records[key]:null;
      if(!rec){
        if(result){result.textContent='No stored record found for '+contract+' token '+tokenId+'.';result.className='status-region';}
        return;
      }
      var parts=[];
      parts.push('Contract: '+(rec.contract||contract));
      parts.push('Token ID: '+(rec.tokenId||tokenId));
      if(rec.owner){parts.push('Owner: '+rec.owner);}
      if(rec.message){parts.push('Message: '+rec.message);}
      if(rec.status){parts.push('Status: '+rec.status);}
      if(result){result.textContent=parts.join(' | ');result.className='status-region';}
    });
  }

  function bind(){
    var connectBtn=document.getElementById('connect-wallet');
    if(connectBtn){connectBtn.addEventListener('click',function(){NS.wallet.connect();});}
    NS.wallet.listen();
  }

  NS.boot=function(){
    var page=document.body&&document.body.dataset?document.body.dataset.page:'';
    if(page==='home'||!page){
      NS.renderFeatured();
      NS.renderSeries();
    }
    if(page==='mint'){
      initMintPage();
    }
    if(page==='exhibitions'){
      handleLookup();
    }
    bind();
  };

  document.addEventListener('DOMContentLoaded',NS.boot);
  if(typeof module!=='undefined'&&module.exports){module.exports=NS;}
})();
