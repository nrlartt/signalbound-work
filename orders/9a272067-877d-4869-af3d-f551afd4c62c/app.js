(function (root, factory) {
  var api = factory();
  root.FloatProfileApp = api;
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CONTRACT_ADDRESS = "0xa9ffD1BABd652cBB8a2fBa0646C4A06D8e64C6E0";
  var RPC_URL = "https://ethereum-sepolia-rpc.publicnode.com";
  var SEL_COORDINATOR = "0xfdf6854c";
  var SEL_PROFILE_COUNT = "0xef43acef";
  var SEL_PROFILES = "0xc36fe3d6";

  var state = {
    profiles: [],
    filteredFloatId: "all",
    loading: false,
    error: "",
    account: ""
  };

  var rpcId = 1;

  function word(value) {
    var n = BigInt(value);
    if (n < BigInt(0)) {
      var mod = BigInt(1) << BigInt(256);
      n = ((n % mod) + mod) % mod;
    }
    return n.toString(16).padStart(64, "0");
  }

  function encodeUint256(n) {
    return word(n);
  }

  function encodeUint32(n) {
    return word(n);
  }

  function decodeUint256(hexWord) {
    return Number(BigInt("0x" + hexWord));
  }

  function decodeUint16(hexWord) {
    return Number(BigInt("0x" + hexWord));
  }

  function decodeUint32(hexWord) {
    return Number(BigInt("0x" + hexWord));
  }

  function decodeAddress(hexWord) {
    return "0x" + hexWord.slice(24, 64).toLowerCase();
  }

  function decodeInt16(hexWord) {
    var v = BigInt("0x" + hexWord);
    var mod = BigInt(1) << BigInt(16);
    var max16 = (BigInt(1) << BigInt(15)) - BigInt(1);
    var val16 = ((v % mod) + mod) % mod;
    if (val16 > max16) {
      return Number(val16 - mod);
    }
    return Number(val16);
  }

  function decodeProfilesReturn(hex) {
    var h = String(hex).replace(/^0x/, "");
    return {
      floatId: decodeUint32(h.slice(0, 64)),
      cycle: decodeUint16(h.slice(64, 128)),
      pressure: decodeUint16(h.slice(128, 192)),
      temperature: decodeInt16(h.slice(192, 256)),
      salinity: decodeUint16(h.slice(256, 320)),
      submitter: decodeAddress(h.slice(320, 384))
    };
  }

  function ethCall(dataHex) {
    rpcId += 1;
    return fetch(RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: rpcId,
        method: "eth_call",
        params: [{ to: CONTRACT_ADDRESS, data: dataHex }, "latest"]
      })
    }).then(function (res) {
      if (!res.ok) {
        throw new Error("RPC request failed (" + res.status + ")");
      }
      return res.json();
    }).then(function (body) {
      if (!body || body.error) {
        var msg = body && body.error && body.error.message ? body.error.message : "RPC error";
        throw new Error(msg);
      }
      if (typeof body.result !== "string") {
        throw new Error("Missing RPC result");
      }
      return body.result;
    });
  }

  function readCoordinator() {
    return ethCall(SEL_COORDINATOR).then(function (hex) {
      var h = String(hex).replace(/^0x/, "");
      return decodeAddress(h.slice(0, 64));
    });
  }

  function readProfileCount() {
    return ethCall(SEL_PROFILE_COUNT).then(function (hex) {
      var h = String(hex).replace(/^0x/, "");
      return decodeUint256(h.slice(0, 64));
    });
  }

  function readProfile(index) {
    var data = SEL_PROFILES + encodeUint256(index);
    return ethCall(data).then(function (hex) {
      return decodeProfilesReturn(hex);
    });
  }

  function formatHundredths(value) {
    var sign = value < 0 ? "-" : "";
    var abs = Math.abs(Number(value));
    var whole = Math.floor(abs / 100);
    var frac = String(abs % 100).padStart(2, "0");
    return sign + String(whole) + "." + frac;
  }

  function formatPressure(value) {
    return String(value);
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) {
      el.textContent = text;
    }
  }

  function setStatus(message, kind) {
    var el = document.getElementById("status");
    if (!el) {
      return;
    }
    el.textContent = message;
    el.className = "status-message" + (kind ? " " + kind : "");
  }

  function showRetry(show) {
    var btn = document.getElementById("retry-button");
    if (btn) {
      btn.hidden = !show;
    }
  }

  function showEmpty(show) {
    var el = document.getElementById("empty-state");
    if (el) {
      el.hidden = !show;
    }
  }

  function clearTable() {
    var tbody = document.getElementById("profiles-body");
    if (tbody) {
      tbody.innerHTML = "";
    }
  }

  function clearChart() {
    var area = document.getElementById("chart-area");
    if (area) {
      area.innerHTML = "";
      var p = document.createElement("p");
      p.className = "chart-placeholder";
      p.textContent = "Chart will appear when profile data loads.";
      area.appendChild(p);
    }
  }

  function renderTable(profiles) {
    var tbody = document.getElementById("profiles-body");
    if (!tbody) {
      return;
    }
    tbody.innerHTML = "";
    profiles.forEach(function (p) {
      var tr = document.createElement("tr");

      var tdIndex = document.createElement("td");
      tdIndex.textContent = String(p.index);
      tr.appendChild(tdIndex);

      var tdFloat = document.createElement("td");
      tdFloat.textContent = String(p.floatId);
      tr.appendChild(tdFloat);

      var tdCycle = document.createElement("td");
      tdCycle.textContent = String(p.cycle);
      tr.appendChild(tdCycle);

      var tdPressure = document.createElement("td");
      tdPressure.textContent = String(p.pressure);
      tr.appendChild(tdPressure);

      var tdTemp = document.createElement("td");
      tdTemp.textContent = formatHundredths(p.temperature);
      tr.appendChild(tdTemp);

      var tdSal = document.createElement("td");
      tdSal.textContent = formatHundredths(p.salinity);
      tr.appendChild(tdSal);

      var tdSub = document.createElement("td");
      tdSub.className = "mono";
      tdSub.textContent = p.submitter;
      tr.appendChild(tdSub);

      tbody.appendChild(tr);
    });
  }

  function makeTicks(min, max, count) {
    if (max === min) {
      return [min];
    }
    var span = max - min;
    var step = span / count;
    if (step <= 0) {
      step = 1;
    }
    var mag = Math.pow(10, Math.floor(Math.log(step) / Math.log(10)));
    var residual = step / mag;
    var nice;
    if (residual <= 1.5) {
      nice = 1;
    } else if (residual <= 3) {
      nice = 2;
    } else if (residual <= 7) {
      nice = 5;
    } else {
      nice = 10;
    }
    step = nice * mag;
    var start = Math.floor(min / step) * step;
    var ticks = [];
    var guard = 0;
    for (var v = start; v <= max + step * 0.001 && guard < 200; v += step) {
      ticks.push(Math.round(v * 1000) / 1000);
      guard += 1;
    }
    if (ticks.length === 0) {
      ticks.push(Math.round(min));
      ticks.push(Math.round(max));
    }
    return ticks;
  }

  function renderChart(profiles) {
    var area = document.getElementById("chart-area");
    if (!area) {
      return;
    }
    area.innerHTML = "";
    if (!profiles || profiles.length === 0) {
      var p = document.createElement("p");
      p.className = "chart-placeholder";
      p.textContent = "No profile data to chart.";
      area.appendChild(p);
      return;
    }

    var temps = profiles.map(function (item) { return item.temperature; });
    var pressures = profiles.map(function (item) { return item.pressure; });
    var minT = Math.min.apply(null, temps);
    var maxT = Math.max.apply(null, temps);
    var minP = Math.min.apply(null, pressures);
    var maxP = Math.max.apply(null, pressures);

    if (minT === maxT) {
      minT = minT - 100;
      maxT = maxT + 100;
    }
    if (minP === maxP) {
      minP = Math.max(0, minP - 100);
      maxP = maxP + 100;
    }

    var tPad = (maxT - minT) * 0.12;
    minT = minT - tPad;
    maxT = maxT + tPad;
    var pPad = (maxP - minP) * 0.12;
    minP = Math.max(0, minP - pPad);
    maxP = maxP + pPad;

    var width = 760;
    var height = 420;
    var margin = { top: 20, right: 30, bottom: 52, left: 78 };
    var iw = width - margin.left - margin.right;
    var ih = height - margin.top - margin.bottom;

    function xScale(t) {
      return margin.left + ((t - minT) / (maxT - minT)) * iw;
    }
    function yScale(pr) {
      return margin.top + ((pr - minP) / (maxP - minP)) * ih;
    }

    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Temperature versus pressure chart showing " + profiles.length + " profile points. Pressure increases downward.");

    var tTicks = makeTicks(minT, maxT, 6);
    var pTicks = makeTicks(minP, maxP, 6);

    pTicks.forEach(function (pr) {
      var y = yScale(pr);
      if (y < margin.top - 1 || y > height - margin.bottom + 1) {
        return;
      }
      var line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(margin.left));
      line.setAttribute("x2", String(width - margin.right));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("class", "chart-grid");
      svg.appendChild(line);

      var label = document.createElementNS(ns, "text");
      label.setAttribute("x", String(margin.left - 10));
      label.setAttribute("y", String(y + 4));
      label.setAttribute("text-anchor", "end");
      label.setAttribute("class", "chart-tick");
      label.textContent = formatPressure(Math.round(pr));
      svg.appendChild(label);
    });

    tTicks.forEach(function (t) {
      var x = xScale(t);
      if (x < margin.left - 1 || x > width - margin.right + 1) {
        return;
      }
      var line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(x));
      line.setAttribute("x2", String(x));
      line.setAttribute("y1", String(margin.top));
      line.setAttribute("y2", String(height - margin.bottom));
      line.setAttribute("class", "chart-grid");
      svg.appendChild(line);

      var label = document.createElementNS(ns, "text");
      label.setAttribute("x", String(x));
      label.setAttribute("y", String(height - margin.bottom + 22));
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("class", "chart-tick");
      label.textContent = formatHundredths(Math.round(t));
      svg.appendChild(label);
    });

    var xAxis = document.createElementNS(ns, "line");
    xAxis.setAttribute("x1", String(margin.left));
    xAxis.setAttribute("x2", String(width - margin.right));
    xAxis.setAttribute("y1", String(height - margin.bottom));
    xAxis.setAttribute("y2", String(height - margin.bottom));
    xAxis.setAttribute("class", "chart-axis");
    svg.appendChild(xAxis);

    var yAxis = document.createElementNS(ns, "line");
    yAxis.setAttribute("x1", String(margin.left));
    yAxis.setAttribute("x2", String(margin.left));
    yAxis.setAttribute("y1", String(margin.top));
    yAxis.setAttribute("y2", String(height - margin.bottom));
    yAxis.setAttribute("class", "chart-axis");
    svg.appendChild(yAxis);

    var xLabel = document.createElementNS(ns, "text");
    xLabel.setAttribute("x", String(margin.left + iw / 2));
    xLabel.setAttribute("y", String(height - 8));
    xLabel.setAttribute("text-anchor", "middle");
    xLabel.setAttribute("class", "chart-axis-label");
    xLabel.textContent = "Temperature (°C)";
    svg.appendChild(xLabel);

    var yLabel = document.createElementNS(ns, "text");
    yLabel.setAttribute("transform", "translate(18 " + (margin.top + ih / 2) + ") rotate(-90)");
    yLabel.setAttribute("text-anchor", "middle");
    yLabel.setAttribute("class", "chart-axis-label");
    yLabel.textContent = "Pressure (dbar, increasing downward)";
    svg.appendChild(yLabel);

    profiles.forEach(function (item) {
      var c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", String(xScale(item.temperature)));
      c.setAttribute("cy", String(yScale(item.pressure)));
      c.setAttribute("r", "5");
      c.setAttribute("class", "chart-point");
      c.setAttribute("data-float-id", String(item.floatId));
      c.setAttribute("data-cycle", String(item.cycle));
      var title = document.createElementNS(ns, "title");
      title.textContent = "Float " + item.floatId + " cycle " + item.cycle + ": " + formatHundredths(item.temperature) + " °C, " + formatPressure(item.pressure) + " dbar";
      c.appendChild(title);
      svg.appendChild(c);
    });

    area.appendChild(svg);
  }

  function populateFilter(profiles) {
    var select = document.getElementById("float-filter");
    if (!select) {
      return;
    }
    var current = state.filteredFloatId;
    var seen = {};
    var ids = [];
    profiles.forEach(function (p) {
      var key = String(p.floatId);
      if (!seen[key]) {
        seen[key] = true;
        ids.push(p.floatId);
      }
    });
    ids.sort(function (a, b) { return a - b; });

    select.innerHTML = "";
    var allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "All floats";
    select.appendChild(allOpt);

    ids.forEach(function (id) {
      var opt = document.createElement("option");
      opt.value = String(id);
      opt.textContent = "Float " + id;
      select.appendChild(opt);
    });

    var hasCurrent = current === "all" || seen[String(current)];
    state.filteredFloatId = hasCurrent ? current : "all";
    select.value = state.filteredFloatId;
  }

  function getFilteredProfiles() {
    if (state.filteredFloatId === "all") {
      return state.profiles.slice();
    }
    var target = Number(state.filteredFloatId);
    return state.profiles.filter(function (p) {
      return p.floatId === target;
    });
  }

  function applyFilter() {
    var filtered = getFilteredProfiles();
    renderTable(filtered);
    renderChart(filtered);

    if (state.profiles.length > 0 && filtered.length === 0) {
      showEmpty(true);
      setStatus("No profiles match float " + state.filteredFloatId + ".", "ready");
      return;
    }

    if (state.profiles.length > 0) {
      showEmpty(false);
      var suffix = state.filteredFloatId === "all" ? "" : " for float " + state.filteredFloatId;
      setStatus("Showing " + filtered.length + " profile" + (filtered.length === 1 ? "" : "s") + suffix + ".", "ready");
    }
  }

  function onFilterChange() {
    var select = document.getElementById("float-filter");
    if (!select) {
      return;
    }
    state.filteredFloatId = select.value;
    applyFilter();
  }

  function loadProfiles() {
    state.loading = true;
    state.error = "";
    setStatus("Loading profiles from Sepolia…", "");
    showRetry(false);
    showEmpty(false);
    clearTable();
    clearChart();

    readCoordinator()
      .then(function (coord) {
        setText("coordinator-value", coord);
        return readProfileCount();
      })
      .then(function (count) {
        setText("profile-count", String(count));
        if (count === 0) {
          state.profiles = [];
          state.loading = false;
          populateFilter([]);
          renderTable([]);
          renderChart([]);
          showEmpty(true);
          setStatus("No profiles archived yet.", "ready");
          return null;
        }

        var promises = [];
        for (var i = 0; i < count; i++) {
          const index = i;
          promises.push(readProfile(index).then(function (p) {
            return {
              index: index,
              floatId: p.floatId,
              cycle: p.cycle,
              pressure: p.pressure,
              temperature: p.temperature,
              salinity: p.salinity,
              submitter: p.submitter
            };
          }));
        }
        return Promise.all(promises);
      })
      .then(function (profiles) {
        if (profiles === null) {
          return;
        }
        state.profiles = profiles;
        state.loading = false;
        populateFilter(profiles);
        applyFilter();
      })
      .catch(function (err) {
        state.loading = false;
        state.error = err && err.message ? err.message : "Unknown error";
        setText("coordinator-value", "—");
        setText("profile-count", "—");
        state.profiles = [];
        populateFilter([]);
        renderTable([]);
        renderChart([]);
        showEmpty(false);
        setStatus("Could not load profiles from Sepolia: " + state.error, "error");
        showRetry(true);
      });
  }

  function connectWallet() {
    var display = document.getElementById("account-display");
    if (!display) {
      return;
    }
    if (!window.ethereum || typeof window.ethereum.request !== "function") {
      display.textContent = "No Ethereum wallet detected. Install a browser wallet to connect.";
      return;
    }
    window.ethereum.request({ method: "eth_requestAccounts", params: [] })
      .then(function (accounts) {
        if (accounts && accounts.length > 0) {
          state.account = String(accounts[0]);
          display.textContent = "Connected: " + state.account;
        } else {
          state.account = "";
          display.textContent = "No account returned by wallet.";
        }
      })
      .catch(function (err) {
        var msg = err && err.message ? err.message : "Connection request failed.";
        display.textContent = "Connection failed: " + msg;
      });
  }

  function bind() {
    var connectBtn = document.getElementById("connect-wallet");
    if (connectBtn) {
      connectBtn.addEventListener("click", connectWallet);
    }
    var retryBtn = document.getElementById("retry-button");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        loadProfiles();
      });
    }
    var filter = document.getElementById("float-filter");
    if (filter) {
      filter.addEventListener("change", onFilterChange);
    }
  }

  function init() {
    setText("contract-address", CONTRACT_ADDRESS);
    bind();
    loadProfiles();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    CONTRACT_ADDRESS: CONTRACT_ADDRESS,
    RPC_URL: RPC_URL,
    SEL_COORDINATOR: SEL_COORDINATOR,
    SEL_PROFILE_COUNT: SEL_PROFILE_COUNT,
    SEL_PROFILES: SEL_PROFILES,
    word: word,
    encodeUint256: encodeUint256,
    encodeUint32: encodeUint32,
    decodeUint256: decodeUint256,
    decodeUint16: decodeUint16,
    decodeUint32: decodeUint32,
    decodeAddress: decodeAddress,
    decodeInt16: decodeInt16,
    decodeProfilesReturn: decodeProfilesReturn,
    ethCall: ethCall,
    readCoordinator: readCoordinator,
    readProfileCount: readProfileCount,
    readProfile: readProfile,
    formatHundredths: formatHundredths,
    loadProfiles: loadProfiles,
    connectWallet: connectWallet,
    applyFilter: applyFilter,
    renderChart: renderChart,
    state: state,
    init: init
  };
});
