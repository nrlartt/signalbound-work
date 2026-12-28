(function () {
  "use strict";

  var data = window.TapestryData || { yarns: [], looms: [], pieces: [] };
  var memory = {};

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadState(key, seed) {
    try {
      var raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (error) {}
    if (Object.prototype.hasOwnProperty.call(memory, key)) return clone(memory[key]);
    return clone(seed);
  }

  function saveState(key, value) {
    memory[key] = clone(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
  }

  function status(id, message, type) {
    var node = document.getElementById(id);
    if (!node) return;
    node.textContent = message;
    node.classList.remove("error", "success");
    if (type) node.classList.add(type);
  }

  function badgeClass(value) {
    return String(value).toLowerCase().replace(/\s+/g, "-");
  }

  function yarns() { return loadState("warpbeam.yarns", data.yarns || []); }
  function looms() { return loadState("warpbeam.looms", data.looms || []); }
  function pieces() { return loadState("warpbeam.pieces", data.pieces || []); }

  function setYarns(value) { saveState("warpbeam.yarns", value); }
  function setLooms(value) { saveState("warpbeam.looms", value); }
  function setPieces(value) { saveState("warpbeam.pieces", value); }

  function renderIndex() {
    var y = yarns();
    var l = looms();
    var p = pieces();
    var ready = y.filter(function (item) { return item.status === "Ready"; }).length;
    var inUse = l.filter(function (item) { return item.status === "In use"; }).length;
    var onLoom = p.filter(function (item) { return item.status === "On loom"; }).length;
    var readyNode = document.getElementById("ready-yarns");
    var useNode = document.getElementById("looms-in-use");
    var onNode = document.getElementById("pieces-on-loom");
    if (readyNode) readyNode.textContent = String(ready);
    if (useNode) useNode.textContent = String(inUse);
    if (onNode) onNode.textContent = String(onLoom);
    status("status-region", "Studio data loaded.", "success");
  }

  function renderYarns() {
    var list = document.getElementById("yarn-list");
    var search = document.getElementById("yarn-search");
    var activeChip = document.querySelector("#yarn-filters .chip.active");
    var fibre = activeChip ? activeChip.getAttribute("data-fibre") : "All";
    var query = search ? search.value.trim().toLowerCase() : "";
    var items = yarns().filter(function (item) {
      var fibreMatch = fibre === "All" || item.fibre === fibre;
      var nameMatch = !query || String(item.name).toLowerCase().indexOf(query) !== -1;
      return fibreMatch && nameMatch;
    });

    if (list) {
      list.innerHTML = "";
      if (!items.length) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No yarn lots match these filters.";
        list.appendChild(empty);
      } else {
        items.forEach(function (item) {
          var card = document.createElement("article");
          card.className = "card";
          card.innerHTML = "<h3></h3><p></p><span class=\"badge\"></span>";
          card.querySelector("h3").textContent = item.name;
          card.querySelector("p").textContent = item.fibre + " - " + item.metres + " metres";
          var badge = card.querySelector(".badge");
          badge.textContent = item.status;
          badge.classList.add(badgeClass(item.status));
          list.appendChild(card);
        });
      }
    }

    var select = document.getElementById("yarn-select");
    if (select) {
      var current = select.value;
      select.innerHTML = "";
      yarns().forEach(function (item) {
        var option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name + " (" + item.status + ")";
        select.appendChild(option);
      });
      if (current) select.value = current;
    }
    status("yarn-status", "Yarn data loaded.", "success");
  }

  function renderLooms() {
    var list = document.getElementById("loom-list");
    var items = looms();
    if (list) {
      list.innerHTML = "";
      if (!items.length) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No loom setups recorded.";
        list.appendChild(empty);
      } else {
        items.forEach(function (item) {
          var card = document.createElement("article");
          card.className = "card";
          card.innerHTML = "<h3></h3><p></p><span class=\"badge\"></span>";
          card.querySelector("h3").textContent = item.name;
          card.querySelector("p").textContent = item.widthCm + " cm wide";
          var badge = card.querySelector(".badge");
          badge.textContent = item.status;
          badge.classList.add(badgeClass(item.status));
          list.appendChild(card);
        });
      }
    }

    var pieceSelect = document.getElementById("piece-select");
    var loomSelect = document.getElementById("loom-select");
    if (pieceSelect) {
      var pieceCurrent = pieceSelect.value;
      pieceSelect.innerHTML = "";
      pieces().forEach(function (item) {
        var option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.title + " (" + item.status + ")";
        pieceSelect.appendChild(option);
      });
      if (pieceCurrent) pieceSelect.value = pieceCurrent;
    }
    if (loomSelect) {
      var loomCurrent = loomSelect.value;
      loomSelect.innerHTML = "";
      looms().forEach(function (item) {
        var option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name + " - " + item.widthCm + " cm (" + item.status + ")";
        loomSelect.appendChild(option);
      });
      if (loomCurrent) loomSelect.value = loomCurrent;
    }
    status("loom-status", "Loom data loaded.", "success");
  }

  function renderPieces() {
    var list = document.getElementById("pieces-list");
    var byStatus = document.getElementById("pieces-by-status");
    var chart = document.getElementById("loom-chart");
    var items = pieces();
    var loomMap = {};
    looms().forEach(function (loom) { loomMap[loom.id] = loom; });

    if (list) {
      list.innerHTML = "";
      if (!items.length) {
        var row = document.createElement("tr");
        var cell = document.createElement("td");
        cell.colSpan = 6;
        cell.textContent = "No pieces recorded.";
        row.appendChild(cell);
        list.appendChild(row);
      } else {
        items.forEach(function (item) {
          var tr = document.createElement("tr");
          var loom = loomMap[item.loomId];
          tr.innerHTML = "<td></td><td></td><td></td><td></td><td></td><td></td>";
          var cells = tr.querySelectorAll("td");
          cells[0].textContent = item.title;
          cells[1].textContent = loom ? loom.name : item.loomId;
          cells[2].textContent = item.widthCm + " cm";
          cells[3].textContent = item.date;
          var badge = document.createElement("span");
          badge.className = "badge " + badgeClass(item.status);
          badge.textContent = item.status;
          cells[4].appendChild(badge);
          var button = document.createElement("button");
          button.type = "button";
          button.className = "danger";
          button.textContent = "Delete";
          button.setAttribute("data-delete-piece", item.id);
          cells[5].appendChild(button);
          list.appendChild(tr);
        });
      }
    }

    if (byStatus) {
      byStatus.innerHTML = "";
      ["On loom", "Finished"].forEach(function (name) {
        var group = items.filter(function (item) { return item.status === name; });
        var panel = document.createElement("div");
        panel.className = "panel";
        var heading = document.createElement("h3");
        heading.textContent = name + " (" + group.length + ")";
        panel.appendChild(heading);
        if (!group.length) {
          var empty = document.createElement("p");
          empty.textContent = "None.";
          panel.appendChild(empty);
        } else {
          var ul = document.createElement("ul");
          group.forEach(function (item) {
            var li = document.createElement("li");
            li.textContent = item.title + " - " + (loomMap[item.loomId] ? loomMap[item.loomId].name : item.loomId);
            ul.appendChild(li);
          });
          panel.appendChild(ul);
        }
        byStatus.appendChild(panel);
      });
    }

    if (chart) {
      chart.innerHTML = "";
      var counts = {};
      looms().forEach(function (loom) { counts[loom.id] = 0; });
      items.forEach(function (item) {
        if (Object.prototype.hasOwnProperty.call(counts, item.loomId)) counts[item.loomId] += 1;
      });
      var max = Math.max(1, Math.max.apply(null, Object.keys(counts).map(function (key) { return counts[key]; })));
      var x = 40;
      Object.keys(counts).forEach(function (key, index) {
        var loom = loomMap[key];
        var count = counts[key];
        var height = Math.round((count / max) * 120);
        var y = 170 - height;
        var bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        bar.setAttribute("x", String(x));
        bar.setAttribute("y", String(y));
        bar.setAttribute("width", "42");
        bar.setAttribute("height", String(height));
        bar.setAttribute("fill", "#1E3A8A");
        chart.appendChild(bar);
        var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", String(x + 21));
        label.setAttribute("y", "195");
        label.setAttribute("text-anchor", "middle");
        label.setAttribute("font-size", "11");
        label.textContent = loom ? loom.name : key;
        chart.appendChild(label);
        var value = document.createElementNS("http://www.w3.org/2000/svg", "text");
        value.setAttribute("x", String(x + 21));
        value.setAttribute("y", String(y - 6));
        value.setAttribute("text-anchor", "middle");
        value.setAttribute("font-size", "11");
        value.textContent = String(count);
        chart.appendChild(value);
        x += 72;
      });
    }

    var loomSelect = document.getElementById("piece-loom");
    if (loomSelect) {
      var current = loomSelect.value;
      loomSelect.innerHTML = "";
      looms().forEach(function (item) {
        var option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name + " (" + item.widthCm + " cm)";
        loomSelect.appendChild(option);
      });
      if (current) loomSelect.value = current;
    }
    status("piece-status", "Piece data loaded.", "success");
  }

  function initIndex() { renderIndex(); }

  function initYarns() {
    renderYarns();
    var search = document.getElementById("yarn-search");
    if (search) search.addEventListener("input", renderYarns);
    var filters = document.getElementById("yarn-filters");
    if (filters) {
      filters.addEventListener("click", function (event) {
        var target = event.target;
        if (!target || !target.classList || !target.classList.contains("chip")) return;
        filters.querySelectorAll(".chip").forEach(function (chip) { chip.classList.remove("active"); });
        target.classList.add("active");
        renderYarns();
      });
    }
    var form = document.getElementById("yarn-status-form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var yarnId = document.getElementById("yarn-select").value;
        var newStatus = document.getElementById("yarn-status-select").value;
        var list = yarns().map(function (item) {
          if (item.id === yarnId) {
            var copy = clone(item);
            copy.status = newStatus;
            return copy;
          }
          return item;
        });
        setYarns(list);
        renderYarns();
        status("yarn-status", "Yarn status updated.", "success");
      });
    }
  }

  function initLooms() {
    renderLooms();
    var form = document.getElementById("loom-assign-form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var pieceId = document.getElementById("piece-select").value;
        var loomId = document.getElementById("loom-select").value;
        var loomList = looms();
        var selected = loomList.filter(function (item) { return item.id === loomId; })[0];
        if (selected && selected.status === "In use") {
          status("loom-status", "Loom is in use.", "error");
          return;
        }
        var updated = loomList.map(function (item) {
          if (item.id === loomId) {
            var copy = clone(item);
            copy.status = "In use";
            return copy;
          }
          return item;
        });
        setLooms(updated);
        renderLooms();
        status("loom-status", "Loom assigned.", "success");
      });
    }
  }

  function initPieces() {
    renderPieces();
    var form = document.getElementById("record-piece-form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var title = document.getElementById("piece-title").value.trim();
        var loomId = document.getElementById("piece-loom").value;
        var width = Number(document.getElementById("piece-width").value);
        var date = document.getElementById("piece-date").value;
        if (title.length < 2 || title.length > 40) {
          status("piece-status", "Enter a title.", "error");
          return;
        }
        if (!Number.isFinite(width) || width < 10 || width > 200) {
          status("piece-status", "Enter 10 to 200 cm.", "error");
          return;
        }
        var loom = looms().filter(function (item) { return item.id === loomId; })[0];
        if (loom && width > loom.widthCm) {
          status("piece-status", "Piece is wider than the loom.", "error");
          return;
        }
        var list = pieces();
        list.push({
          id: "p" + Date.now(),
          title: title,
          loomId: loomId,
          widthCm: width,
          date: date,
          status: "On loom"
        });
        setPieces(list);
        form.reset();
        renderPieces();
        status("piece-status", "Piece recorded.", "success");
      });
    }

    var piecesList = document.getElementById("pieces-list");
    if (piecesList) {
      piecesList.addEventListener("click", function (event) {
        var target = event.target;
        if (!target || !target.getAttribute) return;
        var id = target.getAttribute("data-delete-piece");
        if (!id) return;
        var list = pieces().filter(function (item) { return item.id !== id; });
        setPieces(list);
        renderPieces();
        status("piece-status", "Piece deleted.", "success");
      });
    }

    var exportButton = document.getElementById("export-csv");
    if (exportButton) {
      exportButton.addEventListener("click", function () {
        var rows = [["Title", "Loom", "Width", "Date", "Status"]];
        var loomMap = {};
        looms().forEach(function (loom) { loomMap[loom.id] = loom.name; });
        pieces().forEach(function (item) {
          rows.push([
            item.title,
            loomMap[item.loomId] || item.loomId,
            item.widthCm,
            item.date,
            item.status
          ]);
        });
        var csv = rows.map(function (row) {
          return row.map(function (value) {
            var text = String(value);
            if (/[",\n]/.test(text)) text = "\"" + text.replace(/"/g, "\"\"") + "\"";
            return text;
          }).join(",");
        }).join("\n");
        var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "warpbeam-pieces.csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        status("piece-status", "CSV exported.", "success");
      });
    }
  }

  var page = document.body ? document.body.dataset.page : "";
  if (page === "index") initIndex();
  else if (page === "yarns") initYarns();
  else if (page === "looms") initLooms();
  else if (page === "pieces") initPieces();
})();
