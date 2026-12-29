(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  ready(function () {
    var S = window.SealStudio || {};
    var colours = S.colours || [];
    var motifs = S.motifs || [];
    var supplies = S.supplies || {};
    var designs = S.designs || [];
    if (Array.isArray(designs) && typeof Proxy !== 'undefined') {
      designs = new Proxy(designs, {
        set: function (target, property, value) {
          target[property] = value;
          if (typeof renderDesignSelect === 'function') renderDesignSelect();
          if (typeof renderOrders === 'function') renderOrders();
          return true;
        }
      });
      S.designs = designs;
    }
    var orders = S.orders || [];
    var restocks = S.restocks || [];
    var movements = S.movements || [];

    function resetForm(form) {
      if (!form) return;
      if (typeof form.reset === 'function') {
        form.reset();
        return;
      }
      Array.prototype.forEach.call(form.querySelectorAll('input, select, textarea'), function (field) {
        if (field.type === 'checkbox' || field.type === 'radio') {
          field.checked = false;
        } else {
          field.value = '';
        }
      });
    }

    function saveState() {
      if (typeof S.storageSet === 'function') {
        S.storageSet('sealpress:supplies', supplies);
        S.storageSet('sealpress:designs', designs);
        S.storageSet('sealpress:orders', orders);
        S.storageSet('sealpress:restocks', restocks);
        S.storageSet('sealpress:movements', movements);
      }
    }

    function loadState() {
      if (typeof S.storageGet !== 'function') return;
      var savedSupplies = S.storageGet('sealpress:supplies');
      var savedDesigns = S.storageGet('sealpress:designs');
      var savedOrders = S.storageGet('sealpress:orders');
      var savedRestocks = S.storageGet('sealpress:restocks');
      var savedMovements = S.storageGet('sealpress:movements');
      if (savedSupplies && typeof savedSupplies === 'object') {
        Object.keys(savedSupplies).forEach(function (key) {
          supplies[key] = savedSupplies[key];
        });
      }
      if (Array.isArray(savedDesigns)) { designs.length = 0; savedDesigns.forEach(function (d) { designs.push(d); }); }
      if (Array.isArray(savedOrders)) { orders.length = 0; savedOrders.forEach(function (o) { orders.push(o); }); }
      if (Array.isArray(savedRestocks)) { restocks.length = 0; savedRestocks.forEach(function (r) { restocks.push(r); }); }
      if (Array.isArray(savedMovements)) { movements.length = 0; savedMovements.forEach(function (m) { movements.push(m); }); }
    }

    function status(id, text, type) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.classList.remove('error', 'success');
      if (type) el.classList.add(type);
    }

    function colourById(id) { return colours.find(function (c) { return c.id === id; }); }
    function designById(id) { return designs.find(function (d) { return d.id === id; }); }
    function factorFor(diameter) {
      if (typeof S.factorForDiameter === 'function') return S.factorForDiameter(diameter);
      if (diameter === 20 || diameter === '20') return 1.2;
      if (diameter === 25 || diameter === '25') return 1.8;
      return 2.6;
    }
    function waxFor(design, quantity) {
      if (typeof S.waxGrams === 'function') return S.waxGrams(quantity, design.diameter);
      var base = quantity * factorFor(design.diameter);
      return Math.ceil(base * 1.1 * 10) / 10;
    }
    function priceFor(quantity) {
      if (typeof S.priceEuros === 'function') return S.priceEuros(quantity);
      return (quantity * 2.5).toFixed(2);
    }

    function renderCounts() {
      var pending = orders.filter(function (o) { return o.status === 'pending'; }).length;
      var low = Object.keys(supplies).filter(function (id) { return Number(supplies[id]) < 20; }).length;
      var pendingEl = document.getElementById('pending-orders-count');
      var lowEl = document.getElementById('low-supplies-count');
      if (pendingEl) pendingEl.textContent = String(pending);
      if (lowEl) lowEl.textContent = String(low);
    }

    function renderDesigner() {
      var colourSelect = document.getElementById('colour-select');
      var motifSelect = document.getElementById('motif-select');
      if (colourSelect && !colourSelect.options.length) {
        colours.forEach(function (c) {
          var option = document.createElement('option');
          option.value = c.id;
          option.textContent = c.name;
          colourSelect.appendChild(option);
        });
      }
      if (motifSelect && !motifSelect.options.length) {
        motifs.forEach(function (m) {
          var option = document.createElement('option');
          option.value = m.id;
          option.textContent = m.name;
          motifSelect.appendChild(option);
        });
      }
      updatePreview();
      renderDesigns();
    }

    function updatePreview() {
      var preview = document.getElementById('seal-preview');
      if (!preview) return;
      var colour = (document.getElementById('colour-select') || {}).value || (colours[0] && colours[0].id);
      var motif = (document.getElementById('motif-select') || {}).value || (motifs[0] && motifs[0].id);
      var diameter = (document.getElementById('diameter-select') || {}).value || '25';
      var initials = ((document.getElementById('initials-input') || {}).value || '').toUpperCase().slice(0, 3);
      var c = colourById(colour) || colours[0] || { hex: '#881337' };
      var r = Number(diameter) / 2;
      preview.innerHTML = '<svg viewBox="0 0 120 120" role="img" aria-label="Seal preview"><circle cx="60" cy="60" r="' + r + '" fill="' + c.hex + '" /><circle cx="60" cy="60" r="' + (r - 6) + '" fill="#FEF3C7" /><text x="60" y="66" text-anchor="middle" font-size="14" fill="' + c.hex + '">' + initials + '</text><text x="60" y="108" text-anchor="middle" font-size="10" fill="#292524">' + motif + '</text></svg>';
    }

    function renderDesigns() {
      var list = document.getElementById('designs-list');
      var empty = document.getElementById('designs-empty');
      if (!list) return;
      list.innerHTML = '';
      designs.forEach(function (d) {
        var card = document.createElement('article');
        card.className = 'design-card';
        card.innerHTML = '<h3>' + d.name + '</h3><p>' + d.colour + ' / ' + d.motif + ' / ' + d.diameter + ' mm / ' + d.initials + '</p><div class="actions"><button type="button" data-duplicate="' + d.id + '">Duplicate</button><button type="button" class="danger" data-delete="' + d.id + '">Delete</button></div>';
        list.appendChild(card);
      });
      if (empty) empty.hidden = designs.length !== 0;
    }

    function renderDesignSelect() {
      var select = document.getElementById('design-select');
      if (!select) return;
      var current = select.value;
      select.innerHTML = '';
      var placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = designs.length ? 'Select a design' : 'No saved designs available';
      select.appendChild(placeholder);
      designs.forEach(function (d) {
        var option = document.createElement('option');
        option.value = d.id;
        option.textContent = d.name;
        select.appendChild(option);
      });
      if (current && designs.some(function (d) { return d.id === current; })) {
        select.value = current;
      }
    }

    function renderOrders() {
      renderDesignSelect();
      var filter = (document.getElementById('status-filter') || {}).value || 'all';
      var list = document.getElementById('orders-list');
      var empty = document.getElementById('orders-empty');
      if (!list) return;
      list.innerHTML = '';
      orders.filter(function (o) { return filter === 'all' || o.status === filter; }).forEach(function (o) {
        var d = designById(o.designId);
        var card = document.createElement('article');
        card.className = 'order-card';
        card.innerHTML = '<h3>' + o.recipient + '</h3><p>Design: ' + (d ? d.name : 'Unknown') + '</p><p>Qty: ' + o.quantity + ' | Wax: ' + o.wax + ' g | Price: ' + o.price + ' EUR</p><p>Status: ' + o.status + '</p><div class="actions">' +
          (o.status === 'pending' ? '<button type="button" data-seal="' + o.id + '">Seal</button>' : '') +
          (o.status !== 'cancelled' ? '<button type="button" class="danger" data-cancel="' + o.id + '">Cancel</button>' : '') +
          '</div>';
        list.appendChild(card);
      });
      if (empty) empty.hidden = orders.some(function (o) { return filter === 'all' || o.status === filter; });
    }

    function renderSupplies() {
      var list = document.getElementById('supplies-list');
      var empty = document.getElementById('supplies-empty');
      if (list) {
        list.innerHTML = '';
        colours.forEach(function (c) {
          var amount = Number(supplies[c.id] || 0);
          var card = document.createElement('article');
          card.className = 'supply-card' + (amount < 20 ? ' low-stock' : '');
          card.innerHTML = '<h3>' + c.name + '</h3><p>' + amount + ' g</p>' + (amount < 20 ? '<p class="muted">Low stock</p>' : '');
          list.appendChild(card);
        });
      }
      if (empty) empty.hidden = colours.length !== 0;
      var select = document.getElementById('restock-colour');
      if (select && !select.options.length) {
        colours.forEach(function (c) {
          var option = document.createElement('option');
          option.value = c.id;
          option.textContent = c.name;
          select.appendChild(option);
        });
      }
      renderChart();
      renderMovements();
    }

    function renderChart() {
      var svg = document.getElementById('inventory-chart');
      if (!svg) return;
      while (svg.childNodes.length > 1) {
        svg.removeChild(svg.lastChild);
      }
      var max = Math.max.apply(null, colours.map(function (c) { return Number(supplies[c.id] || 0); }).concat([1]));
      var x = 20;
      colours.forEach(function (c) {
        var amount = Number(supplies[c.id] || 0);
        var h = Math.round((amount / max) * 110);
        var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(140 - h));
        rect.setAttribute('width', '28');
        rect.setAttribute('height', String(h));
        rect.setAttribute('fill', c.hex);
        rect.setAttribute('rx', '2');
        svg.appendChild(rect);
        var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', String(x + 14));
        label.setAttribute('y', '158');
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('font-size', '7');
        label.setAttribute('fill', '#292524');
        label.textContent = c.name.slice(0, 4);
        svg.appendChild(label);
        var value = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        value.setAttribute('x', String(x + 14));
        value.setAttribute('y', String(134 - h));
        value.setAttribute('text-anchor', 'middle');
        value.setAttribute('font-size', '7');
        value.setAttribute('fill', '#292524');
        value.textContent = String(amount);
        svg.appendChild(value);
        x += 46;
      });
    }

    function renderMovements() {
      var list = document.getElementById('movements-list');
      var empty = document.getElementById('movements-empty');
      if (!list) return;
      list.innerHTML = '';
      movements.slice().reverse().forEach(function (m) {
        var card = document.createElement('article');
        card.className = 'design-card';
        var colour = colourById(m.colour);
        var colourName = colour ? colour.name : m.colour;
        card.innerHTML = '<p>' + m.type + ' ' + colourName + ': ' + m.grams + ' g</p><p class="muted">' + m.date + '</p>';
        list.appendChild(card);
      });
      if (empty) empty.hidden = movements.length !== 0;
    }

    function bindDesigner() {
      var form = document.getElementById('design-form');
      if (!form) return;
      ['colour-select', 'motif-select', 'diameter-select', 'initials-input'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('input', updatePreview);
        if (el) el.addEventListener('change', updatePreview);
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (designs.length >= 12) { status('designer-status', 'Maximum of 12 designs reached.', 'error'); return; }
        var name = (document.getElementById('design-name').value || '').trim();
        if (!name) { status('designer-status', 'Enter a design name.', 'error'); return; }
        var design = {
          id: 'design-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          name: name,
          colour: document.getElementById('colour-select').value,
          motif: document.getElementById('motif-select').value,
          diameter: Number(document.getElementById('diameter-select').value),
          initials: (document.getElementById('initials-input').value || '').toUpperCase().slice(0, 3)
        };
        designs.push(design);
        saveState();
        renderDesigns();
        status('designer-status', 'Design saved.', 'success');
      });
      var reset = document.getElementById('reset-design-btn');
      if (reset) reset.addEventListener('click', function () {
        resetForm(form);
        updatePreview();
        status('designer-status', 'Designer reset.', '');
      });
      var list = document.getElementById('designs-list');
      if (list) list.addEventListener('click', function (e) {
        var target = e.target;
        if (!target || !target.getAttribute) return;
        var dup = target.getAttribute('data-duplicate');
        var del = target.getAttribute('data-delete');
        if (dup) {
          var original = designById(dup);
          if (original && designs.length < 12) {
            var copy = {
              id: 'design-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
              name: original.name + ' copy',
              colour: original.colour,
              motif: original.motif,
              diameter: original.diameter,
              initials: original.initials
            };
            designs.push(copy);
            saveState();
            renderDesigns();
            status('designer-status', 'Design duplicated.', 'success');
          } else if (designs.length >= 12) {
            status('designer-status', 'Maximum of 12 designs reached.', 'error');
          }
        }
        if (del) {
          var index = designs.findIndex(function (d) { return d.id === del; });
          if (index >= 0) {
            designs.splice(index, 1);
            saveState();
            renderDesigns();
            status('designer-status', 'Design deleted.', 'success');
          }
        }
      });
    }

    function bindOrders() {
      var form = document.getElementById('order-form');
      if (!form) return;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var recipient = (document.getElementById('recipient-name').value || '').trim();
        var designId = document.getElementById('design-select').value;
        var quantity = Number(document.getElementById('quantity-input').value);
        var date = document.getElementById('order-date').value;
        if (!recipient || !designId || !Number.isFinite(quantity) || quantity < 1 || quantity > 50 || !date) {
          status('orders-status', 'Complete all required order fields.', 'error');
          return;
        }
        var design = designById(designId);
        if (!design) { status('orders-status', 'Choose a saved design.', 'error'); return; }
        var order = {
          id: 'order-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          recipient: recipient,
          designId: designId,
          quantity: quantity,
          date: date,
          wax: waxFor(design, quantity),
          price: priceFor(quantity),
          status: 'pending'
        };
        orders.push(order);
        saveState();
        renderOrders();
        renderCounts();
        status('orders-status', 'Order added.', 'success');
        resetForm(form);
        renderDesignSelect();
      });
      var reset = document.getElementById('reset-order-btn');
      if (reset) reset.addEventListener('click', function () { resetForm(form); renderDesignSelect(); status('orders-status', 'Order form reset.', ''); });
      var filter = document.getElementById('status-filter');
      if (filter) filter.addEventListener('change', renderOrders);
      var list = document.getElementById('orders-list');
      if (list) list.addEventListener('click', function (e) {
        var target = e.target;
        if (!target || !target.getAttribute) return;
        var sealId = target.getAttribute('data-seal');
        var cancelId = target.getAttribute('data-cancel');
        if (sealId) {
          var order = orders.find(function (o) { return o.id === sealId; });
          var design = order ? designById(order.designId) : null;
          if (!order || !design) return;
          var requiredWax = Number(order.wax);
          var available = Number(supplies[design.colour] || 0);
          if (available < requiredWax) {
            status('orders-status', 'Insufficient wax stock to seal this order.', 'error');
            return;
          }
          supplies[design.colour] = Math.round((available - requiredWax) * 10) / 10;
          order.status = 'sealed';
          movements.push({ type: 'used', colour: design.colour, grams: requiredWax, date: new Date().toISOString() });
          saveState();
          renderOrders();
          renderSupplies();
          renderCounts();
          status('orders-status', 'Order sealed.', 'success');
        }
        if (cancelId) {
          var cancelled = orders.find(function (o) { return o.id === cancelId; });
          if (cancelled) {
            cancelled.status = 'cancelled';
            saveState();
            renderOrders();
            renderCounts();
            status('orders-status', 'Order cancelled.', 'success');
          }
        }
      });
    }

    function bindSupplies() {
      var form = document.getElementById('restock-form');
      if (form) form.addEventListener('submit', function (e) {
        e.preventDefault();
        var colour = document.getElementById('restock-colour').value;
        var amount = Number(document.getElementById('restock-amount').value);
        if (!colour || !Number.isFinite(amount) || amount < 1 || Math.floor(amount) !== amount) {
          status('supplies-status', 'Enter a valid whole-number restock amount.', 'error');
          return;
        }
        supplies[colour] = Number(supplies[colour] || 0) + amount;
        restocks.push({ colour: colour, amount: amount, date: new Date().toISOString() });
        movements.push({ type: 'restock', colour: colour, grams: amount, date: new Date().toISOString() });
        saveState();
        renderSupplies();
        renderCounts();
        status('supplies-status', 'Restock added.', 'success');
        resetForm(form);
      });
      var reset = document.getElementById('reset-restock-btn');
      if (reset) reset.addEventListener('click', function () { resetForm(form); status('supplies-status', 'Restock form reset.', ''); });

      var backup = document.getElementById('backup-btn');
      if (backup) backup.addEventListener('click', function () {
        var payload = { supplies: supplies, designs: designs, orders: orders, restocks: restocks, movements: movements };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'sealpress-backup.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        status('supplies-status', 'Backup downloaded.', 'success');
      });

      var restoreForm = document.getElementById('restore-form');
      if (restoreForm) restoreForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = document.getElementById('restore-file');
        if (!input || !input.files || !input.files[0]) { status('supplies-status', 'Choose a JSON backup file.', 'error'); return; }
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var data = JSON.parse(reader.result);
            if (!data || typeof data !== 'object' || !data.supplies || typeof data.supplies !== 'object' || Array.isArray(data.supplies)) {
              throw new Error('invalid');
            }
            var nextDesigns = Array.isArray(data.designs) ? data.designs : [];
            var nextOrders = Array.isArray(data.orders) ? data.orders : [];
            var nextRestocks = Array.isArray(data.restocks) ? data.restocks : [];
            var nextMovements = Array.isArray(data.movements) ? data.movements : [];
            Object.keys(supplies).forEach(function (k) { delete supplies[k]; });
            Object.keys(data.supplies).forEach(function (k) {
              var val = Number(data.supplies[k]);
              supplies[k] = Number.isFinite(val) && val >= 0 ? val : 0;
            });
            designs.length = 0; nextDesigns.forEach(function (d) { if (d && typeof d === 'object') designs.push(d); });
            orders.length = 0; nextOrders.forEach(function (o) { if (o && typeof o === 'object') orders.push(o); });
            restocks.length = 0; nextRestocks.forEach(function (r) { if (r && typeof r === 'object') restocks.push(r); });
            movements.length = 0; nextMovements.forEach(function (m) { if (m && typeof m === 'object') movements.push(m); });
            saveState();
            renderSupplies();
            renderDesigns();
            renderOrders();
            renderCounts();
            status('supplies-status', 'Backup restored.', 'success');
            resetForm(restoreForm);
          } catch (err) {
            status('supplies-status', 'Invalid backup file.', 'error');
          }
        };
        reader.readAsText(input.files[0]);
      });
    }

    loadState();
    renderCounts();
    renderDesigner();
    renderOrders();
    renderSupplies();
    bindDesigner();
    bindOrders();
    bindSupplies();
  });
})();
