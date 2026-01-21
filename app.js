const map = L.map('map').setView([39.8283, -98.5795], 5); // Centered on US for NEXRAD focus

// Add base map with clear borders (OpenStreetMap with country outlines)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

// Overlay NEXRAD-like radar data (using RainViewer API for free radar tiles)
const radarLayer = L.tileLayer('https://tilecache.rainviewer.com/v2/radar/{time}/256/{z}/{x}/{y}/2/1_1.png', {
  attribution: 'RainViewer',
  opacity: 0.6
}).addTo(map);

// Update radar every 10 minutes (simulate real-time)
setInterval(() => {
  fetch('https://api.rainviewer.com/public/weather-maps.json')
    .then(res => res.json())
    .then(data => {
      const latest = data.radar.past[data.radar.past.length - 1].time;
      radarLayer.setUrl(`https://tilecache.rainviewer.com/v2/radar/${latest}/256/{z}/{x}/{y}/2/1.png`);
    });
}, 600000);

// Sidebar toggle
document.getElementById('closeSidebar').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('closed');
});

// Login/Logout
let loggedIn = false;
document.getElementById('loginBtn').addEventListener('click', async () => {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const res = await fetch('/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  const data = await res.json();
  if (data.success) {
    loggedIn = true;
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('alertForm').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'inline';
    loadAlerts();
  } else {
    alert('Invalid login');
  }
});
document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/logout', { method: 'POST' });
  loggedIn = false;
  document.getElementById('loginForm').style.display = 'block';
  document.getElementById('alertForm').style.display = 'none';
  document.getElementById('logoutBtn').style.display = 'none';
});

// Load and display alerts
let alertPolygons = [];
function loadAlerts() {
  fetch('/alerts')
    .then(res => res.json())
    .then(alerts => {
      document.getElementById('alertsList').innerHTML = '';
      alertPolygons.forEach(p => map.removeLayer(p)); // Clear old polygons
      alertPolygons = [];
      alerts.forEach(alert => {
        // Add to sidebar
        const div = document.createElement('div');
        div.className = `alert-item ${alert.type}`;
        div.innerHTML = `<h3>${alert.title}</h3><p>${alert.message}</p>`;
        if (loggedIn) {
          const delBtn = document.createElement('button');
          delBtn.textContent = 'Delete';
          delBtn.addEventListener('click', () => deleteAlert(alert.id));
          div.appendChild(delBtn);
        }
        document.getElementById('alertsList').appendChild(div);

        // Add polygon to map
        const polygon = L.polygon(alert.polygon, { color: alert.type === 'warning' ? 'red' : 'yellow', fillOpacity: 0.3 }).addTo(map);
        alertPolygons.push(polygon);
      });
    });
}

// Delete alert
async function deleteAlert(id) {
  await fetch(`/alert/${id}`, { method: 'DELETE' });
  loadAlerts();
}

// Draw polygon for alert
let drawnPolygon = null;
document.getElementById('drawPolygon').addEventListener('click', () => {
  if (drawnPolygon) map.removeLayer(drawnPolygon);
  drawnPolygon = new L.Draw.Polygon(map, {}).enable(); // Requires Leaflet.Draw plugin (add via CDN if needed)
  // For simplicity, assume polygon is drawn manually; in full code, integrate Leaflet.Draw
});

// Issue alert
document.getElementById('issueAlert').addEventListener('click', async () => {
  if (!loggedIn || !drawnPolygon) return alert('Login and draw a polygon first');
  const type = document.getElementById('alertType').value;
  const title = document.getElementById('alertTitle').value;
  const message = document.getElementById('alertMessage').value;
  const polygon = drawnPolygon.getLatLngs()[0].map(latlng => [latlng.lat, latlng.lng]); // Get coords
  await fetch('/issue-alert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, title, message, polygon }) });
  loadAlerts();
  drawnPolygon = null;
});

// Initial load
loadAlerts();