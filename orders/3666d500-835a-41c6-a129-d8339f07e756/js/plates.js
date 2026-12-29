(function(){
  'use strict';
  var D = window.SilverData || {};
  var G = window.SilverGuild || {};
  var key = (D.storageKeys && D.storageKeys.plates) || 'silverplate.plates';
  var seeds = Array.isArray(D.plates) ? D.plates : [];
  var sizeFilter = document.getElementById('size-filter');
  var sortSelect = document.getElementById('sort-order');
  var list = document.getElementById('plate-list');
  var status = document.getElementById('plates-status');

  function setStatus(message, type){
    if(!status) return;
    status.textContent = message;
    status.className = 'status' + (type ? ' ' + type : '');
  }

  function loadPlates(){
    if(G.getJSON) return G.getJSON(key, seeds.slice());
    return seeds.slice();
  }

  function savePlates(plates){
    if(G.setJSON) G.setJSON(key, plates);
  }

  function render(){
    if(!list) return;
    var plates = loadPlates();
    var size = sizeFilter ? sizeFilter.value : 'all';
    var filtered = plates.filter(function(plate){
      return size === 'all' || plate.size === size;
    });
    filtered.sort(function(a, b){
      return (sortSelect && sortSelect.value === 'desc') ? b.year - a.year : a.year - b.year;
    });
    list.innerHTML = '';
    if(!filtered.length){
      list.innerHTML = '<div class="empty">No plates match the selected size.</div>';
      setStatus('No plates to display.', '');
      return;
    }
    filtered.forEach(function(plate){
      var card = document.createElement('article');
      card.className = 'card plate-card';
      var title = document.createElement('h3');
      title.textContent = plate.sitter;
      var meta = document.createElement('p');
      meta.textContent = plate.year + ' · ' + plate.size.replace('-', ' ');
      var tarnish = document.createElement('div');
      tarnish.className = 'tarnish';
      tarnish.setAttribute('aria-label', 'Tarnish level ' + plate.tarnish + ' of 5');
      for(var i = 0; i <= 5; i++){
        var dot = document.createElement('span');
        if(i < plate.tarnish) dot.className = 'active';
        tarnish.appendChild(dot);
      }
      var control = document.createElement('label');
      control.textContent = 'Tarnish';
      var input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '5';
      input.step = '1';
      input.value = String(plate.tarnish);
      input.setAttribute('aria-label', 'Tarnish level for ' + plate.sitter);
      input.addEventListener('change', function(){
        var all = loadPlates();
        var target = all.find(function(item){ return item.id === plate.id; });
        if(target){
          target.tarnish = Math.max(0, Math.min(5, Number(input.value)));
          savePlates(all);
          render();
        }
      });
      control.appendChild(input);
      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(tarnish);
      card.appendChild(control);
      list.appendChild(card);
    });
    setStatus(filtered.length + ' plate' + (filtered.length === 1 ? '' : 's') + ' shown.', '');
  }

  if(sizeFilter) sizeFilter.addEventListener('change', render);
  if(sortSelect) sortSelect.addEventListener('change', render);
  render();
})();