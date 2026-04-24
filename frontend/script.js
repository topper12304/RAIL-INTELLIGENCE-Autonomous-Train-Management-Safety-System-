const BASE = "http://127.0.0.1:8000";

// ─── Auth helpers ───
function getToken() {
  return localStorage.getItem("rail_token");
}

function setToken(token) {
  localStorage.setItem("rail_token", token);
}

function clearToken() {
  localStorage.removeItem("rail_token");
}

function authHeaders() {
  const token = getToken();
  return token ? {"Authorization": `Bearer ${token}`} : {};
}

function showAuth() {
  document.getElementById("authOverlay").style.display = "flex";
  document.getElementById("mainApp").style.display = "none";
}

function showApp() {
  document.getElementById("authOverlay").style.display = "none";
  document.getElementById("mainApp").style.display = "block";
}

function showLogin() {
  document.getElementById("loginForm").style.display = "block";
  document.getElementById("registerForm").style.display = "none";
  document.getElementById("loginError").textContent = "";
}

function showRegister() {
  document.getElementById("loginForm").style.display = "none";
  document.getElementById("registerForm").style.display = "block";
  document.getElementById("registerError").textContent = "";
}

async function doLogin() {
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  if (!username || !password) {
    document.getElementById("loginError").textContent = "Enter username and password";
    return;
  }
  try {
    const res = await fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username, password})
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Login failed");
    }
    const data = await res.json();
    setToken(data.access_token);
    await checkAuth();
  } catch (e) {
    document.getElementById("loginError").textContent = e.message;
  }
}

async function doRegister() {
  const username = document.getElementById("registerUsername").value.trim();
  const password = document.getElementById("registerPassword").value;
  const confirm = document.getElementById("registerConfirm").value;
  if (!username || !password) {
    document.getElementById("registerError").textContent = "Enter username and password";
    return;
  }
  if (password !== confirm) {
    document.getElementById("registerError").textContent = "Passwords do not match";
    return;
  }
  try {
    const res = await fetch(`${BASE}/auth/register`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username, password})
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Registration failed");
    }
    const data = await res.json();
    // Auto-login after register
    const loginRes = await fetch(`${BASE}/auth/login`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username, password})
    });
    const loginData = await loginRes.json();
    setToken(loginData.access_token);
    await checkAuth();
  } catch (e) {
    document.getElementById("registerError").textContent = e.message;
  }
}

async function checkAuth() {
  const token = getToken();
  if (!token) {
    showAuth();
    return;
  }
  try {
    const res = await fetch(`${BASE}/auth/me`, {
      headers: {"Authorization": `Bearer ${token}`}
    });
    if (!res.ok) throw new Error("Invalid token");
    const data = await res.json();
    document.getElementById("userDisplay").textContent = `👤 ${data.username}`;
    showApp();
  } catch (e) {
    clearToken();
    showAuth();
  }
}

function doLogout() {
  clearToken();
  showAuth();
}

function showResult(outputId, data, title) {
  const el = document.getElementById(outputId);
  if (data.error) {
    el.innerHTML = `<div class="error">❌ ${data.error}</div>`;
    return;
  }
  // Network route visualisation
  if (data.distance !== undefined && Array.isArray(data.path)) {
    if (data.path.length === 0) {
      el.innerHTML = `
        <h4>${title}</h4>
        <div class="result-card">
          <div class="route-distance" style="color:#c62828">🚧 No route found between the selected stations!</div>
        </div>
      `;
      return;
    }
    const pathHtml = data.path.map((node, i) => {
      if (i === data.path.length - 1) {
        return `<div class="route-station end">${node}</div>`;
      }
      return `<div class="route-station">${node}</div><div class="route-track">🚂</div>`;
    }).join('');
    el.innerHTML = `
      <h4>${title}</h4>
      <div class="result-card">
        <div class="route-visual">${pathHtml}</div>
        <div class="route-distance">🛤️ Total Distance: <strong>${data.distance}</strong> km</div>
      </div>
    `;
    return;
  }
  // Generic pretty fallback
  const rows = Object.entries(data).map(([k, v]) => {
    const displayVal = Array.isArray(v) ? v.join(', ') : String(v);
    return `<div class="kv-row"><span class="kv-key">${k}</span><span class="kv-val">${displayVal}</span></div>`;
  }).join('');
  el.innerHTML = `<h4>${title}</h4><div class="result-card">${rows}</div>`;
}

function showSimpleResult(outputId, html) {
  document.getElementById(outputId).innerHTML = `<div class="result">${html}</div>`;
}

// ─── Network helpers ───
function addNode(value = "") {
  const container = document.getElementById("networkNodes");
  const row = document.createElement("div");
  row.className = "node-row";
  row.innerHTML = `
    <input type="text" placeholder="Node ID" class="node-input" value="${value}">
    <button type="button" onclick="removeNode(this)">❌</button>
  `;
  container.appendChild(row);
  row.querySelector('.node-input').focus();
}

function removeNode(btn) {
  if (document.querySelectorAll('#networkNodes .node-row').length > 1) {
    btn.parentElement.remove();
  }
}

function addEdge(from = "", to = "", weight = "") {
  const container = document.getElementById("networkEdges");
  const row = document.createElement("div");
  row.className = "edge-row";
  row.innerHTML = `
    <input type="text" placeholder="From" class="edge-from" value="${from}">
    <input type="text" placeholder="To" class="edge-to" value="${to}">
    <input type="number" placeholder="Weight" class="edge-weight" min="0" step="any" value="${weight}">
    <button type="button" onclick="removeEdge(this)">❌</button>
  `;
  container.appendChild(row);
  row.querySelector('.edge-from').focus();
}

function removeEdge(btn) {
  if (document.querySelectorAll('#networkEdges .edge-row').length > 1) {
    btn.parentElement.remove();
  }
}

function addBlockedEdge(from = "", to = "", weight = "") {
  const container = document.getElementById("blockedEdges");
  const row = document.createElement("div");
  row.className = "edge-row";
  row.innerHTML = `
    <input type="text" placeholder="From" class="edge-from" value="${from}">
    <input type="text" placeholder="To" class="edge-to" value="${to}">
    <input type="number" placeholder="Weight" class="edge-weight" min="0" step="any" value="${weight}">
    <button type="button" onclick="removeBlockedEdge(this)">❌</button>
  `;
  container.appendChild(row);
  row.querySelector('.edge-from').focus();
}

function removeBlockedEdge(btn) {
  if (document.querySelectorAll('#blockedEdges .edge-row').length > 1) {
    btn.parentElement.remove();
  }
}

async function computePath() {
  try {
    const nodes = [];
    document.querySelectorAll('#networkNodes .node-input').forEach(input => {
      const v = input.value.trim();
      if (v) nodes.push(v);
    });
    if (nodes.length === 0) throw new Error("Add at least one node");

    const edges = [];
    document.querySelectorAll('#networkEdges .edge-row').forEach(row => {
      const from = row.querySelector('.edge-from').value.trim();
      const to = row.querySelector('.edge-to').value.trim();
      const w = parseFloat(row.querySelector('.edge-weight').value);
      if (from && to && !isNaN(w)) {
        edges.push({u: from, v: to, w});
      }
    });

    const blockedEdges = [];
    document.querySelectorAll('#blockedEdges .edge-row').forEach(row => {
      const from = row.querySelector('.edge-from').value.trim();
      const to = row.querySelector('.edge-to').value.trim();
      const w = parseFloat(row.querySelector('.edge-weight').value);
      if (from && to && !isNaN(w)) {
        blockedEdges.push({u: from, v: to, w});
      }
    });

    const source = document.getElementById("networkSource").value.trim();
    const target = document.getElementById("networkTarget").value.trim();
    if (!source || !target) throw new Error("Enter source and target");

    const data = {nodes, edges, blocked_edges: blockedEdges, source, target};
    console.log("Network data:", data);
    console.log("Fetching", `${BASE}/network/shortest-path`);
    const res = await fetch(`${BASE}/network/shortest-path`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });
    console.log("Response status:", res.status);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    const result = await res.json();
    showResult("networkOutput", result, "✅ Shortest Path Found");
  } catch (e) {
    console.error("Network error:", e);
    showResult("networkOutput", {error: e.message}, "Network Error");
  }
}

function loadNetworkExample() {
  document.getElementById("networkNodes").innerHTML = '';
  document.getElementById("networkEdges").innerHTML = '';
  document.getElementById("blockedEdges").innerHTML = '';

  ["A", "B", "C"].forEach(n => addNode(n));
  addEdge("A", "B", 1);
  addEdge("B", "C", 2);
  addEdge("A", "C", 5);
  document.getElementById("networkSource").value = "A";
  document.getElementById("networkTarget").value = "C";
}

async function computePlatforms() {
  try {
    const inputs = document.querySelectorAll('#platformIntervals .time-input');
    const intervals = [];
    for (let i = 0; i < inputs.length; i += 2) {
      const arrStr = inputs[i].value.trim();
      const depStr = inputs[i+1].value.trim();
      if (arrStr && depStr) {
        const arr = parseInt(arrStr);
        const dep = parseInt(depStr);
        if (!isNaN(arr) && !isNaN(dep) && arr < dep) {
          intervals.push({arrival: arr, departure: dep});
        }
      }
    }
    if (intervals.length === 0) throw new Error("Add at least one train interval");
    const data = {intervals};
    console.log("Platform data:", data);
    const res = await fetch(`${BASE}/platform/min-platforms`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const result = await res.json();
    showSimpleResult("platformOutput", `<strong>🚉 Min Platforms:</strong> <span style="font-size:1.5em;color:#4CAF50">${result.min_platforms}</span>`);
  } catch (e) {
    console.error("Platform error:", e);
    showResult("platformOutput", {error: e.message}, "Platform Error");
  }
}

function addInterval() {
  const container = document.getElementById("platformIntervals");
  const row = document.createElement("div");
  row.className = "interval-row";
  row.innerHTML = `
    <input type="number" placeholder="Arrival (min)" class="time-input" min="0">
    <input type="number" placeholder="Departure (min)" class="time-input" min="0">
    <button type="button" onclick="removeInterval(this)">❌</button>
  `;
  container.appendChild(row);
  row.querySelector('.time-input').focus();
}

function removeInterval(btn) {
  if (document.querySelectorAll('#platformIntervals .interval-row').length > 1) {
    btn.parentElement.remove();
  }
}

function loadPlatformExample() {
  document.getElementById("platformIntervals").innerHTML = '';
  const examples = [[900,910],[940,1200],[950,1120],[1100,1130],[1500,1900],[1800,2000]];
  examples.forEach(([arr, dep]) => addIntervalCustom(arr, dep));
}

function addIntervalCustom(arr, dep) {
  addInterval();
  const inputs = document.querySelectorAll('#platformIntervals .time-input');
  const lastArr = inputs[inputs.length - 2];
  const lastDep = inputs[inputs.length - 1];
  lastArr.value = arr;
  lastDep.value = dep;
}

async function detectFault() {
  try {
    const coachStr = document.getElementById("coachIds").value.trim();
    if (!coachStr) throw new Error("Enter coach IDs");
    const coachIds = coachStr.split(',').map(s => s.trim()).filter(Boolean);
    const faultyIndex = parseInt(document.getElementById("faultyIndex").value);
    if (isNaN(faultyIndex)) throw new Error("Valid faulty index");
    const data = {coach_ids: coachIds, faulty_index: faultyIndex};
    console.log("Coach data:", data);
    const res = await fetch(`${BASE}/coach/fault-location`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const result = await res.json();
    let msg = `Coach sequence: ${result.coach_ids.join(' → ')}`;
    if (result.faulty_index === -1) {
      msg += '<br><strong style="color:green">✅ No faulty coach detected</strong>';
    } else {
      msg += `<br><strong style="color:orange">⚠️ Fault at index ${result.faulty_index}: ${result.coach_ids[result.faulty_index]}</strong>`;
    }
    showSimpleResult("coachOutput", msg);
  } catch (e) {
    console.error("Coach error:", e);
    showResult("coachOutput", {error: e.message}, "Coach Error");
  }
}

function loadCoachExample() {
  document.getElementById("coachIds").value = "C1, C2, C3, C4";
  document.getElementById("faultyIndex").value = 1;
}

function addZone() {
  const container = document.getElementById("unsafeZones");
  const row = document.createElement("div");
  row.className = "zone-row";
  row.innerHTML = `
    <input type="number" placeholder="Start km" class="zone-input" min="0">
    <input type="number" placeholder="End km" class="zone-input" min="0">
    <button type="button" onclick="removeZone(this)">❌</button>
  `;
  container.appendChild(row);
  row.querySelector('.zone-input').focus();
}

function removeZone(btn) {
  if (document.querySelectorAll('#unsafeZones .zone-row').length > 1) {
    btn.parentElement.remove();
  }
}

async function safetyStop() {
  try {
    const positionStr = document.getElementById("safetyPosition").value.trim();
    if (!positionStr) throw new Error("Enter position");
    const position = parseInt(positionStr);
    const inputs = document.querySelectorAll('#unsafeZones .zone-input');
    const zones = [];
    for (let i = 0; i < inputs.length; i += 2) {
      const startStr = inputs[i].value.trim();
      const endStr = inputs[i+1].value.trim();
      if (startStr && endStr) {
        const start = parseInt(startStr);
        const end = parseInt(endStr);
        if (!isNaN(start) && !isNaN(end) && start < end) {
          zones.push({start, end});
        }
      }
    }
    const data = {position, unsafe_zones: zones};
    console.log("Safety data:", data);
    const res = await fetch(`${BASE}/safety/emergency-stop`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    const result = await res.json();
    const statusEmoji = result.final_state === "STOPPED" ? "🛑" : "⚠️";
    let msg = `<strong>${statusEmoji} State: ${result.final_state}</strong><br>`;
    if (result.final_position !== position) {
      msg += `<strong style="color:orange">Moved to safe: ${result.final_position} km (from ${position} km)</strong>`;
    } else {
      msg += `Position: ${result.final_position} km`;
    }
    showSimpleResult("safetyOutput", msg);
  } catch (e) {
    console.error("Safety error:", e);
    showResult("safetyOutput", {error: e.message}, "Safety Error");
  }
}

function loadSafetyExample() {
  document.getElementById("safetyPosition").value = "15";
  document.getElementById("unsafeZones").innerHTML = '';
  addZoneCustom(10, 20);
}

function addZoneCustom(start, end) {
  addZone();
  const inputs = document.querySelectorAll('#unsafeZones .zone-input');
  const lastStart = inputs[inputs.length - 2];
  const lastEnd = inputs[inputs.length - 1];
  lastStart.value = start;
  lastEnd.value = end;
}

// Auto-load examples on start
window.onload = async () => {
  await checkAuth();
  loadNetworkExample();
  loadCoachExample();
  loadSafetyExample();
  addInterval(); // one empty for platforms
};
