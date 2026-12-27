(function(){
  'use strict';
  var kit = window.HoopstitchKit || {};
  var WETH = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
  var SELECTOR = '0xd0e30db0';
  var PLEDGE_KEY = 'hoopstitch.pledges';
  var ACTION_KEY = 'hoopstitch.actions';
  var MIN_WRAP = 100000000000000n;
  var RESERVE = 1000000000000000n;

  function safeGet(key){ try { return localStorage.getItem(key); } catch (e) { return null; } }
  function safeSet(key, value){ try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  function loadList(key){ var raw = safeGet(key); if (!raw) return []; try { var parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch (e) { return []; } }
  function saveList(key, list){ return safeSet(key, JSON.stringify(list)); }
  function notice(text){ var el = document.getElementById('wrap-status'); if (el){ el.textContent = text; el.classList.add('status--error'); } }
  function statusEl(id, text, kind){ var el = document.getElementById(id); if (!el) return; el.textContent = text; el.classList.remove('status--error','status--ready'); if (kind === 'error') el.classList.add('status--error'); if (kind === 'ready') el.classList.add('status--ready'); }
  function toHex(value){ return '0x' + value.toString(16); }
  function textToHex(text){ var bytes = new TextEncoder().encode(text); return '0x' + Array.from(bytes).map(function(b){ return b.toString(16).padStart(2,'0'); }).join(''); }
  function copyText(value){
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(value).catch(function(){}); return; }
    var area = document.createElement('textarea'); area.value = value; document.body.appendChild(area); area.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(area);
  }
  function getProvider(){
    var providers = kit.discoverProviders ? kit.discoverProviders() : [];
    if (!providers.length && window.ethereum) providers = [{ provider: window.ethereum }];
    return providers.length ? providers[0].provider : null;
  }
  function getAccount(){
    var provider = getProvider();
    if (!provider) return Promise.resolve(null);
    return kit.request(provider, 'eth_accounts', []).then(function(accounts){ return accounts && accounts.length ? accounts[0] : null; }).catch(function(){ return null; });
  }
  function getChainId(provider){ return kit.request(provider, 'eth_chainId', []).catch(function(){ return null; }); }
  function getBalance(provider, address){
    if (!provider || !address) return Promise.reject(new Error('No wallet'));
    return kit.request(provider, 'eth_getBalance', [address, 'latest']);
  }
  function renderPledgeHistory(){
    var wrap = document.getElementById('pledge-history');
    if (!wrap) return;
    var pledges = loadList(PLEDGE_KEY);
    if (!pledges.length){ wrap.textContent = 'No saved pledges.'; return; }
    var table = document.createElement('table');
    table.innerHTML = '<thead><tr><th>Address</th><th>Date</th><th>Signature</th></tr></thead><tbody></tbody>';
    var tbody = table.querySelector('tbody');
    pledges.forEach(function(pledge){
      var row = document.createElement('tr');
      row.innerHTML = '<td>' + pledge.address + '</td><td>' + pledge.date + '</td><td>' + pledge.signature.slice(0,18) + '...</td>';
      tbody.appendChild(row);
    });
    wrap.innerHTML = '';
    wrap.appendChild(table);
  }
  function renderActionHistory(){
    var wrap = document.getElementById('wrap-history');
    if (!wrap) return;
    var actions = loadList(ACTION_KEY);
    if (!actions.length){ wrap.textContent = 'No wrap actions.'; return; }
    var table = document.createElement('table');
    table.innerHTML = '<thead><tr><th>Hash</th><th>Amount</th><th>Result</th></tr></thead><tbody></tbody>';
    var tbody = table.querySelector('tbody');
    actions.forEach(function(action){
      var row = document.createElement('tr');
      row.innerHTML = '<td>' + action.hash + '</td><td>' + action.amount + ' ETH</td><td>' + action.result + '</td>';
      tbody.appendChild(row);
    });
    wrap.innerHTML = '';
    wrap.appendChild(table);
  }
  function saveAction(action){
    var actions = loadList(ACTION_KEY);
    actions.unshift(action);
    if (actions.length > 10) actions = actions.slice(0, 10);
    saveList(ACTION_KEY, actions);
    renderActionHistory();
  }

  function signPledge(){
    getAccount().then(function(address){
      if (!address){ statusEl('pledge-status', 'Connect a wallet first.', 'error'); return; }
      var provider = getProvider();
      getChainId(provider).then(function(chainId){
        if (chainId !== kit.SEPOLIA_CHAIN_ID){ statusEl('pledge-status', 'Switch to Sepolia first.', 'error'); return; }
        var date = new Date().toISOString().slice(0, 10);
        var text = 'I will return each skein to its drawer and loosen the hoop after stitching. - ' + address + ' - ' + date;
        var pledgeText = document.getElementById('pledge-text');
        if (pledgeText) pledgeText.textContent = text;
        kit.request(provider, 'personal_sign', [textToHex(text), address]).then(function(signature){
          var input = document.getElementById('pledge-signature');
          if (input) input.value = signature;
          var pledges = loadList(PLEDGE_KEY);
          pledges.unshift({ address: address, date: date, signature: signature, createdAt: new Date().toISOString() });
          if (pledges.length > 5) pledges = pledges.slice(0, 5);
          saveList(PLEDGE_KEY, pledges);
          renderPledgeHistory();
          statusEl('pledge-status', 'Pledge signed off chain.', 'ready');
        }).catch(function(error){
          statusEl('pledge-status', (error && error.message) ? error.message : 'Signing failed.', 'error');
        });
      });
    });
  }

  function ethToWei(text){
    var parts = String(text || '').trim().split('.');
    if (parts.length > 2 || !/^\d+(\.\d*)?$/.test(text.trim())) return null;
    var whole = parts[0] || '0';
    var frac = (parts[1] || '').padEnd(18, '0').slice(0, 18);
    try { return BigInt(whole) * 1000000000000000000n + BigInt(frac || '0'); } catch (e) { return null; }
  }

  function updateWrapBalances(before, after, hash){
    var el = document.getElementById('wrap-balances');
    if (el) el.textContent = 'Before: ' + kit.formatWei(before) + ' | After: ' + kit.formatWei(after);
    var status = document.getElementById('wrap-status');
    if (status) status.textContent = 'Wrapped. Hash: ' + hash;
  }

  function pollReceipt(provider, hash, beforeWei, amountWei){
    var timer = null;
    function check(){
      kit.request(provider, 'eth_getTransactionReceipt', [hash]).then(function(receipt){
        if (!receipt){ timer = setTimeout(check, 4000); return; }
        getBalance(provider, null).catch(function(){});
        getAccount().then(function(address){
          if (!address) return;
          getBalance(provider, address).then(function(after){
            if (receipt.status === '0x1' || receipt.status === 1 || receipt.status === true) {
              statusEl('wrap-status', 'Wrapped.', 'ready');
              updateWrapBalances(beforeWei, after, hash);
            } else {
              statusEl('wrap-status', 'Transaction reverted on chain.', 'error');
              var el = document.getElementById('wrap-balances');
              if (el) el.textContent = 'Before: ' + kit.formatWei(beforeWei) + ' | After: ' + kit.formatWei(after);
            }
            saveAction({ hash: hash, amount: kit.formatUnits(amountWei, 18), result: receipt.status === '0x1' || receipt.status === 1 || receipt.status === true ? 'Wrapped' : 'Reverted', createdAt: new Date().toISOString() });
          }).catch(function(){
            statusEl('wrap-status', receipt.status === '0x1' || receipt.status === 1 || receipt.status === true ? 'Wrapped.' : 'Transaction reverted on chain.', receipt.status === '0x1' || receipt.status === 1 || receipt.status === true ? 'ready' : 'error');
          });
        });
      }).catch(function(){ timer = setTimeout(check, 4000); });
    }
    timer = setTimeout(check, 4000);
  }

  function reviewWrap(){
    var amountText = document.getElementById('wrap-amount').value.trim();
    var amountWei = ethToWei(amountText);
    if (amountWei === null){ notice('Enter a valid ETH amount.'); return; }
    getAccount().then(function(address){
      if (!address){ notice('Connect a wallet first.'); return; }
      var provider = getProvider();
      getChainId(provider).then(function(chainId){
        if (chainId !== kit.SEPOLIA_CHAIN_ID){ notice('Switch to Sepolia first.'); return; }
        getBalance(provider, address).then(function(balance){
          var balanceWei = BigInt(balance);
          var spendable = balanceWei > RESERVE ? balanceWei - RESERVE : 0n;
          if (amountWei < MIN_WRAP || amountWei > spendable){ notice('Not enough ETH.'); return; }
          var reviewValue = document.getElementById('review-value');
          if (reviewValue) reviewValue.textContent = 'Value: ' + amountText + ' ETH (' + amountWei.toString() + ' wei)';
          var details = document.querySelector('[data-testid="write-summary"]');
          if (details) details.open = true;
          statusEl('wrap-status', 'Review the transaction, then confirm.', '');
        }).catch(function(){ notice('Could not read balance.'); });
      });
    });
  }

  function confirmWrap(){
    var amountText = document.getElementById('wrap-amount').value.trim();
    var amountWei = ethToWei(amountText);
    if (amountWei === null){ notice('Enter a valid ETH amount.'); return; }
    getAccount().then(function(address){
      if (!address){ notice('Connect a wallet first.'); return; }
      var provider = getProvider();
      getChainId(provider).then(function(chainId){
        if (chainId !== kit.SEPOLIA_CHAIN_ID){ notice('Switch to Sepolia first.'); return; }
        getBalance(provider, address).then(function(balance){
          var balanceWei = BigInt(balance);
          var spendable = balanceWei > RESERVE ? balanceWei - RESERVE : 0n;
          if (amountWei < MIN_WRAP || amountWei > spendable){ notice('Not enough ETH.'); return; }
          var beforeWei = balanceWei;
          kit.request(provider, 'eth_sendTransaction', [{
            from: address,
            to: WETH,
            value: toHex(amountWei),
            data: SELECTOR
          }]).then(function(hash){
            statusEl('wrap-status', 'Transaction submitted: ' + hash, '');
            var hashEl = document.getElementById('wrap-hash');
            if (!hashEl){
              var p = document.createElement('p');
              p.id = 'wrap-hash';
              p.innerHTML = 'Hash: <span></span> <button type="button" id="copy-hash-btn">Copy</button>';
              var status = document.getElementById('wrap-status');
              if (status && status.parentNode) status.parentNode.insertBefore(p, status.nextSibling);
              hashEl = document.getElementById('wrap-hash');
            }
            var span = hashEl ? hashEl.querySelector('span') : null;
            if (span) span.textContent = hash;
            var copyBtn = document.getElementById('copy-hash-btn');
            if (copyBtn) copyBtn.onclick = function(){ copyText(hash); };
            pollReceipt(provider, hash, beforeWei, amountWei);
          }).catch(function(error){
            notice((error && error.message) ? error.message : 'Transaction failed.');
          });
        }).catch(function(){ notice('Could not read balance.'); });
      });
    });
  }

  function bind(){
    try { localStorage.getItem(PLEDGE_KEY); localStorage.getItem(ACTION_KEY); } catch (e) { notice('localStorage is unavailable.'); }
    renderPledgeHistory();
    renderActionHistory();

    var signBtn = document.getElementById('sign-pledge-btn');
    if (signBtn) signBtn.addEventListener('click', signPledge);
    var copySigBtn = document.getElementById('copy-signature-btn');
    if (copySigBtn) copySigBtn.addEventListener('click', function(){
      var input = document.getElementById('pledge-signature');
      if (input && input.value) copyText(input.value);
    });

    var halfBtn = document.getElementById('half-btn');
    if (halfBtn) halfBtn.addEventListener('click', function(){
      getAccount().then(function(address){
        if (!address){ notice('Connect a wallet first.'); return; }
        var provider = getProvider();
        getBalance(provider, address).then(function(balance){
          var balanceWei = BigInt(balance);
          var spendable = balanceWei > RESERVE ? balanceWei - RESERVE : 0n;
          var half = spendable / 2n;
          var input = document.getElementById('wrap-amount');
          if (input) input.value = kit.formatUnits(half, 18);
        }).catch(function(){ notice('Could not read balance.'); });
      });
    });

    var form = document.getElementById('wrap-form');
    if (form) form.addEventListener('submit', function(event){ event.preventDefault(); reviewWrap(); });
    var confirmBtn = document.getElementById('confirm-wrap-btn');
    if (confirmBtn) confirmBtn.addEventListener('click', confirmWrap);
    var clearBtn = document.getElementById('clear-history-btn');
    if (clearBtn) clearBtn.addEventListener('click', function(){
      if (!window.confirm('Clear wrap history?')) return;
      saveList(ACTION_KEY, []);
      renderActionHistory();
      statusEl('wrap-status', 'History cleared.', 'ready');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();