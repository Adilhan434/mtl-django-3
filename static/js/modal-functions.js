console.log("🔧 Starting to load modal-functions.js");

// Ensure format helpers are available globally so functions defined in any order can use them
(function () {
  function _formatDate(dateString) {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const year = String(date.getFullYear()).slice(-2);
      return `${month}/${day}/${year}`;
    } catch (e) {
      return dateString;
    }
  }

  function _formatDateTime(dateString) {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch (e) {
      return dateString;
    }
  }

  if (typeof window.formatDate !== 'function') {
    window.formatDate = _formatDate;
  }
  if (typeof window.formatDateTime !== 'function') {
    window.formatDateTime = _formatDateTime;
  }
})();

// Expose convenient globals for legacy code that expects `formatDate(...)`/`formatDateTime(...)` name resolution
var formatDate = window.formatDate;
var formatDateTime = window.formatDateTime;

// =============================================================================
// КАРТА КОНТЕЙНЕРА - МЕНЕДЖЕР (Централизованное управление)
// =============================================================================

const ContainerMapManager = {
  map: null,
  routeLine: null,
  portMarkers: [],
  shipMarker: null,

  // Инициализация карты
  initMap(containerId = "containerMap") {
    const mapContainer = document.getElementById(containerId);
    if (!mapContainer) {
      console.warn("Map container not found:", containerId);
      return null;
    }

    // Очищаем предыдущую карту
    this.clearAll();

    // Создаём новую карту
    this.map = L.map(containerId, {
      center: [45, -20],
      zoom: 3,
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(this.map);

    console.log("✅ Map initialized");
    return this.map;
  },

  // Очистка всех элементов с карты
  clearAll() {
    if (this.routeLine) {
      this.routeLine.remove();
      this.routeLine = null;
    }
    if (this.portMarkers && this.portMarkers.length > 0) {
      this.portMarkers.forEach((marker) => marker.remove());
      this.portMarkers = [];
    }
    if (this.shipMarker) {
      this.shipMarker.remove();
      this.shipMarker = null;
    }
    if (this.map) {
      try {
        this.map.remove();
      } catch (e) {
        console.warn("Error removing map:", e);
      }
      this.map = null;
    }
  },

  // Отрисовка маршрута
  drawRoute(coordinates, options = {}) {
    if (!this.map || !coordinates || coordinates.length < 2) {
      console.warn("Cannot draw route: invalid map or coordinates");
      return null;
    }

    // Удаляем старый маршрут
    if (this.routeLine) {
      this.routeLine.remove();
    }

    const defaultOptions = {
      color: "#3b82f6",
      weight: 4,
      opacity: 0.8,
      dashArray: "15, 10",
    };

    this.routeLine = L.polyline(coordinates, {
      ...defaultOptions,
      ...options,
    }).addTo(this.map);

    console.log("✅ Route drawn with", coordinates.length, "points");
    return this.routeLine;
  },

  // Добавление портов
  addPorts(ports) {
    if (!this.map || !ports || ports.length === 0) {
      console.warn("Cannot add ports: invalid map or ports data");
      return;
    }

    // Очищаем старые маркеры портов
    if (this.portMarkers.length > 0) {
      this.portMarkers.forEach((marker) => marker.remove());
      this.portMarkers = [];
    }

    ports.forEach((port, index) => {
      if (
        !port.lat ||
        !port.lng ||
        !isFinite(port.lat) ||
        !isFinite(port.lng)
      ) {
        return;
      }

      const isStart = index === 0;
      const isEnd = index === ports.length - 1;

      const portIcon = L.divIcon({
        className: "custom-div-icon",
        html: `
                    <div style="
                        width: 32px;
                        height: 32px;
                        background: ${isStart ? "#ef4444" : isEnd ? "#10b981" : "#f59e0b"
          };
                        border: 3px solid white;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-weight: bold;
                        font-size: 18px;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                    ">${isStart ? "⚓" : isEnd ? "🏁" : index + 1}</div>
                `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([port.lat, port.lng], { icon: portIcon }).addTo(
        this.map
      );

      const stepsHtml =
        port.steps && port.steps.length > 0
          ? port.steps
            .map((step) => `${step.action_type}: ${step.action_date}`)
            .join("<br>")
          : "No steps available";

      marker.bindPopup(`
                <div style="font-family: 'Poppins', sans-serif;">
                    <strong>${port.city}</strong><br>
                    ${stepsHtml}
                </div>
            `);

      this.portMarkers.push(marker);
    });

    console.log("✅ Added", this.portMarkers.length, "port markers");
  },

  // Добавление корабля
  addShip(lat, lng, options = {}) {
    console.log("🚢🚢🚢 ContainerMapManager.addShip CALLED with coordinates:", {
      lat,
      lng,
    });
    console.log("🚢 Stack trace:", new Error().stack);

    if (!this.map || !isFinite(lat) || !isFinite(lng)) {
      console.warn("Cannot add ship: invalid coordinates", { lat, lng });
      return null;
    }

    // Удаляем старый маркер корабля
    if (this.shipMarker) {
      this.shipMarker.remove();
    }

    const shipIcon = L.divIcon({
      className: "custom-ship-marker",
      html: `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" width="24px" height="24px">
                    <path d="M0 0h24v24H0z" fill="none"/>
                    <path d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z"/>
                </svg>
            `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    this.shipMarker = L.marker([lat, lng], {
      icon: shipIcon,
      zIndexOffset: 1000,
      ...options,
    }).addTo(this.map);

    console.log("✅ Ship marker added at", lat, lng);
    console.log("🗺️ Ship position analysis:", {
      position: [lat, lng],
      Houston_coords: [29.7216, -95.2572],
      Klaipeda_coords: [55.7047, 21.1353],
      isNearHouston: Math.abs(lat - 29.7216) < 1.0 && Math.abs(lng - (-95.2572)) < 1.0,
      isNearKlaipeda: Math.abs(lat - 55.7047) < 1.0 && Math.abs(lng - 21.1353) < 1.0,
      distFromHouston_degrees: Math.sqrt(Math.pow(lat - 29.7216, 2) + Math.pow(lng - (-95.2572), 2)).toFixed(4),
      distFromKlaipeda_degrees: Math.sqrt(Math.pow(lat - 55.7047, 2) + Math.pow(lng - 21.1353, 2)).toFixed(4),
      leafletMarker_latLng: this.shipMarker.getLatLng()
    });
    
    return this.shipMarker;
  },

  // Центрирование карты на маршруте
  fitBounds(padding = null) {
    if (!this.map || !this.routeLine) {
      console.warn("Cannot fit bounds: no map or route");
      return;
    }

    try {
      const bounds = this.routeLine.getBounds();
      if (
        bounds &&
        (typeof bounds.isValid === "function" ? bounds.isValid() : true)
      ) {
        const paddingOptions = padding || {
          paddingTopLeft: [10, 90],
          paddingBottomRight: [10, 10],
          maxZoom: 6,
        };
        this.map.fitBounds(bounds, paddingOptions);
        console.log("✅ Map bounds fitted");
      }
    } catch (e) {
      console.warn("Error fitting bounds:", e);
    }
  },
};

// =============================================================================
// Add these helper functions
Number.prototype.toRadians = function () {
  return (this * Math.PI) / 180;
};
Number.prototype.toDegrees = function () {
  return (this * 180) / Math.PI;
};

// Function to update shipment progress based on current status
function updateShipmentProgress(status) {
  const callId = 'USP-' + Date.now();
  console.log('═══════════════════════════════════════════════════════');
  console.log('🔄 updateShipmentProgress() CALLED');
  console.log('🆔 Call ID:', callId);
  console.log('═══════════════════════════════════════════════════════');
  console.log('📊 Input status:', status);
  console.log('📞 Called from:');
  console.trace();
  
  const containerBefore = document.getElementById('modal-timeline-container');
  console.log('📦 BEFORE updateShipmentProgress [' + callId + ']:');
  console.log('  Container HTML length:', containerBefore?.innerHTML.length);
  console.log('  Has progress elements?', !!document.getElementById('modal-progress-auction-circle'));
  
  const statusToUse = status || latestOrderStatus?.current_status || "";
  const statusLower = (statusToUse || "").toLowerCase();
  console.log('📊 Status lowercase:', statusLower);

  // Define progress stages
  const stages = [
  { name: 'auction', circle: 'modal-progress-auction-circle', label: 'modal-progress-auction-label', line: null },
  { name: 'received', circle: 'modal-progress-received-circle', label: 'modal-progress-received-label', line: 'modal-progress-line-1' },
  { name: 'loaded', circle: 'modal-progress-loaded-circle', label: 'modal-progress-loaded-label', line: 'modal-progress-line-2' },
    { name: 'transit', circle: 'modal-progress-transit-circle', label: 'modal-progress-transit-label', line: 'modal-progress-line-3' },
    { name: 'transit', circle: 'modal-progress-transit-circle', label: 'modal-progress-transit-label', line: 'modal-progress-line-3' },
  { name: 'arrived', circle: 'modal-progress-arrived-circle', label: 'modal-progress-arrived-label', line: 'modal-progress-line-4' }
  ];
  
  console.log('📋 Defined', stages.length, 'stages');

  // Determine current stage index based on status
  let currentStageIndex = -1;

  if (statusLower.includes('arrived') || statusLower.includes('at destination') || statusLower.includes('atdestination') || statusLower.includes('delivered')) {
    currentStageIndex = 4; // Arrived
    console.log('✅ Stage matched: ARRIVED (index 4)');
  } else if (statusLower.includes('transit') || statusLower.includes('shipping') || statusLower.includes('voyage')) {
    currentStageIndex = 3; // In Transit
    console.log('✅ Stage matched: IN TRANSIT (index 3)');
  } else if (statusLower.includes('loaded') || statusLower.includes('departed')) {
    currentStageIndex = 2; // Loaded
    console.log('✅ Stage matched: LOADED (index 2)');
  } else if (statusLower.includes('received') || statusLower.includes('on hand') || statusLower.includes('picked')) {
    currentStageIndex = 1; // Received
    console.log('✅ Stage matched: RECEIVED (index 1)');
  } else {
    currentStageIndex = 0; // Default to auction
    console.log('⚠️ No match found, defaulting to AUCTION (index 0)');
  }

  console.log('🎯 Final currentStageIndex:', currentStageIndex);
  console.log('🔄 Starting to update', stages.length, 'stage elements...');

  // Update each stage
  stages.forEach((stage, index) => {
    console.log(`\n--- [${callId}] Processing stage ${index}: ${stage.name} ---`);
    console.log('  Looking for circle:', stage.circle);
    console.log('  Looking for label:', stage.label);
    console.log('  Looking for line:', stage.line);
    
    const circle = document.getElementById(stage.circle);
    const label = document.getElementById(stage.label);
    const line = stage.line ? document.getElementById(stage.line) : null;
    
    console.log('  Circle element found:', !!circle);
    console.log('  Label element found:', !!label);
    console.log('  Line element found:', !!line);
    
    if (circle) {
      console.log('  Circle BEFORE class:', circle.className);
    }

    if (circle && label) {
      console.log('  ✅ Both circle and label found, proceeding with update');
      if (index < currentStageIndex) {
        // Completed stages - green
        console.log('  🟢 COMPLETED stage - applying GREEN styles');
        circle.className = 'w-10 h-10 rounded-full bg-green-500 flex items-center justify-center z-10';
        const icon = circle.querySelector('i');
        if (icon) {
          icon.className = icon.className.replace('text-gray-500', 'text-white').replace('text-blue-600', 'text-white');
          console.log('    Icon class updated:', icon.className);
        }
        label.className = 'text-xs font-medium text-green-700';
        if (line) {
          line.className = 'h-1 w-full bg-green-500';
          console.log('    Line class updated:', line.className);
        }
      } else if (index === currentStageIndex) {
        // Current stage - blue with pulse
        console.log('  🔵 CURRENT stage - applying BLUE styles with pulse');
        circle.className = 'w-10 h-10 rounded-full bg-blue-500 animate-pulse flex items-center justify-center z-10';
        const icon = circle.querySelector('i');
        if (icon) {
          icon.className = icon.className.replace('text-gray-500', 'text-white').replace('text-green-700', 'text-white');
          console.log('    Icon class updated:', icon.className);
        }
        label.className = 'text-xs font-medium text-blue-600 font-bold';
        if (line) {
          line.className = 'h-1 w-full bg-gray-300';
          console.log('    Line class updated:', line.className);
        }
      } else {
        // Future stages - gray
        console.log('  ⚪ FUTURE stage - applying GRAY styles');
        circle.className = 'w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center z-10';
        const icon = circle.querySelector('i');
        if (icon) {
          icon.className = icon.className.replace('text-white', 'text-gray-500').replace('text-blue-600', 'text-gray-500');
          console.log('    Icon class updated:', icon.className);
        }
        label.className = 'text-xs font-medium text-gray-500';
        if (line) {
          line.className = 'h-1 w-full bg-gray-300';
          console.log('    Line class updated:', line.className);
        }
      }
      console.log('  Final circle className:', circle.className);
      console.log('  Final label className:', label.className);
    } else {
      console.error('  ❌ Missing elements!');
      if (!circle) console.error('    Missing circle element:', stage.circle);
      if (!label) console.error('    Missing label element:', stage.label);
    }
  });
  console.log('\n✅ updateShipmentProgress COMPLETED');
  console.log('═══════════════════════════════════════════════════════\n');
}

function rhumbDistance(from, to, radius = 6371) {
  // in km
  const R = radius;
  const φ1 = from.lat.toRadians(),
    φ2 = to.lat.toRadians();
  const Δφ = φ2 - φ1;
  let Δλ = Math.abs(to.lng - from.lng).toRadians();
  if (Δλ > Math.PI) Δλ -= 2 * Math.PI;
  const Δψ = Math.log(
    Math.tan(φ2 / 2 + Math.PI / 4) / Math.tan(φ1 / 2 + Math.PI / 4)
  );
  const q = Math.abs(Δψ > 10e-12) ? Δφ / Δψ : Math.cos(φ1);
  const Δ = Math.sqrt(Δφ * Δφ + q * q * Δλ * Δλ);
  return Δ * R;
}

function rhumbBearing(from, to) {
  const φ1 = from.lat.toRadians(),
    φ2 = to.lat.toRadians();
  let Δλ = (to.lng - from.lng).toRadians();
  if (Math.abs(Δλ) > Math.PI) Δλ -= 2 * Math.PI;
  const Δψ = Math.log(
    Math.tan(φ2 / 2 + Math.PI / 4) / Math.tan(φ1 / 2 + Math.PI / 4)
  );
  const θ = Math.atan2(Δλ, Δψ);
  return (θ.toDegrees() + 360) % 360;
}

function rhumbDestination(from, brng, dist, radius = 6371) {
  const δ = dist / radius;
  const φ1 = from.lat.toRadians(),
    λ1 = from.lng.toRadians();
  const θ = brng.toRadians();
  const Δφ = δ * Math.cos(θ);
  let φ2 = φ1 + Δφ;
  if (Math.abs(φ2) > Math.PI / 2) φ2 = φ2 > 0 ? Math.PI - φ2 : -Math.PI - φ2;
  const Δψ = Math.log(
    Math.tan(φ2 / 2 + Math.PI / 4) / Math.tan(φ1 / 2 + Math.PI / 4)
  );
  const q = Math.abs(Δψ > 10e-12) ? Δφ / Δψ : Math.cos(φ1);
  const Δλ = (δ * Math.sin(θ)) / q;
  let λ2 = λ1 + Δλ;
  λ2 = ((λ2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return { lat: φ2.toDegrees(), lng: λ2.toDegrees() };
}

// Updated interpolateAlongPolyline (using rhumb for distance and position)
function interpolateAlongPolyline(points, t, mapInstance) {
  const clamped = Math.min(1, Math.max(0, t || 0));
  if (!Array.isArray(points) || points.length < 2)
    return points && points[0]
      ? { lat: points[0].lat, lng: points[0].lng }
      : { lat: 0, lng: 0 };
  const segLengths = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const d = rhumbDistance(a, b);
    segLengths.push(d);
    total += d;
  }
  if (total === 0) return { lat: points[0].lat, lng: points[0].lng };
  const target = clamped * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const nextAcc = acc + segLengths[i];
    if (target <= nextAcc) {
      const localD = target - acc;
      const a = points[i];
      const bearing = rhumbBearing(a, points[i + 1]);
      return rhumbDestination(a, bearing, localD);
    }
    acc = nextAcc;
  }
  const last = points[points.length - 1];
  return { lat: last.lat, lng: last.lng };
}

// Updated getInitialPositionAndSegment
function getInitialPositionAndSegment(routePath, t, map) {
  const points = routePath.map((p) => ({ lat: p[0], lng: p[1] }));
  const segLengths = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = rhumbDistance(points[i], points[i + 1]);
    segLengths.push(d);
    total += d;
  }
  if (total === 0)
    return { position: points[0], segmentIndex: 0, localProgress: 0 };
  const target = Math.min(1, Math.max(0, t)) * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const nextAcc = acc + segLengths[i];
    if (target <= nextAcc) {
      const localD = target - acc;
      const a = points[i];
      const bearing = rhumbBearing(points[i], points[i + 1]);
      const position = rhumbDestination(a, bearing, localD);
      const localProgress = localD / (segLengths[i] || 1);
      return { position, segmentIndex: i, localProgress };
    }
    acc = nextAcc;
  }
  return {
    position: points[points.length - 1],
    segmentIndex: points.length - 2,
    localProgress: 1,
  };
}

// Updated animateShip (use rhumbDestination for position, rhumbBearing for angle)
function animateShip(shipMarker, routePath, map, startProgress = 0) {
  const { position, segmentIndex, localProgress } =
    getInitialPositionAndSegment(routePath, startProgress, map);

  let currentIndex = segmentIndex;
  let initialProgress = localProgress;

  function move() {
    if (currentIndex >= routePath.length - 1) {
      currentIndex = 0;
      initialProgress = 0;
    }

    const start = {
      lat: routePath[currentIndex][0],
      lng: routePath[currentIndex][1],
    };
    const end = {
      lat: routePath[currentIndex + 1][0],
      lng: routePath[currentIndex + 1][1],
    };
    const bearing = rhumbBearing(start, end);
    const segDistance = rhumbDistance(start, end);

    // Set rotation
    let angle = bearing + 90; // Adjust for SVG
    const iconElement = shipMarker.getElement().querySelector("svg");
    if (iconElement) {
      iconElement.style.transform = `rotate(${angle}deg)`;
    }

    // Initial position using rhumb
    let currentD = initialProgress * segDistance;
    let currentPos = rhumbDestination(start, bearing, currentD);
    shipMarker.setLatLng([currentPos.lat, currentPos.lng]);

    const duration = 10000;
    const startTime = performance.now();

    function animate(currentTime) {
      const elapsedTime = currentTime - startTime;
      const progress =
        initialProgress +
        (1 - initialProgress) * Math.min(elapsedTime / duration, 1);
      const d = progress * segDistance;
      let pos = rhumbDestination(start, bearing, d);
      shipMarker.setLatLng([pos.lat, pos.lng]);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        currentIndex++;
        initialProgress = 0;
        move();
      }
    }
    requestAnimationFrame(animate);
  }
  move();
}

// ❌ УДАЛЕНО: displaySeaRouteOnMap - старая система отображения карты
// Использовала ShippingRoutes class и создавала конфликт с новой системой ContainerMapManager
// Новая система: initContainerMapWithData() (строка ~2605)

// VIN Search functionality
console.log("🔧 Starting to load modal-functions.js");

// 🗺️ PORT COORDINATES DATABASE - Major world ports
const PORT_COORDINATES = {
  // USA East Coast
  'savannah': { lat: 32.0809, lng: -81.0912 },
  'newark': { lat: 40.6844, lng: -74.1647 },
  'new york': { lat: 40.6844, lng: -74.1647 },
  'charleston': { lat: 32.7876, lng: -79.9309 },
  'baltimore': { lat: 39.2667, lng: -76.5833 },
  'norfolk': { lat: 36.9467, lng: -76.3297 },
  'miami': { lat: 25.7743, lng: -80.1846 },
  'jacksonville': { lat: 30.3964, lng: -81.6111 },
  
  // USA West Coast
  'los angeles': { lat: 33.7389, lng: -118.2703 },
  'long beach': { lat: 33.7549, lng: -118.2087 },
  'oakland': { lat: 37.7959, lng: -122.2798 },
  'seattle': { lat: 47.6017, lng: -122.3346 },
  'tacoma': { lat: 47.2706, lng: -122.4102 },
  
  // USA Gulf Coast
  'houston': { lat: 29.7216, lng: -95.2572 },
  'galveston': { lat: 29.3013, lng: -94.7977 },
  
  // Europe - Baltic Sea
  'klaipeda': { lat: 55.7047, lng: 21.1353 },
  'klaipėda': { lat: 55.7047, lng: 21.1353 },
  'riga': { lat: 56.9496, lng: 24.1052 },
  'tallinn': { lat: 59.4416, lng: 24.7536 },
  'gdansk': { lat: 54.4035, lng: 18.6728 },
  'gdynia': { lat: 54.5189, lng: 18.5319 },
  
  // Europe - North Sea
  'hamburg': { lat: 53.5396, lng: 9.9897 },
  'rotterdam': { lat: 51.9244, lng: 4.4777 },
  'antwerp': { lat: 51.2867, lng: 4.4114 },
  'bremerhaven': { lat: 53.5395, lng: 8.5809 },
  'amsterdam': { lat: 52.3745, lng: 4.8979 },
  
  // Europe - Mediterranean
  'barcelona': { lat: 41.3500, lng: 2.1667 },
  'valencia': { lat: 39.4561, lng: -0.3545 },
  'genoa': { lat: 44.4072, lng: 8.9346 },
  'piraeus': { lat: 37.9485, lng: 23.6294 },
  
  // Middle East
  'jebel ali': { lat: 25.0096, lng: 55.0618 },
  'dubai': { lat: 25.0096, lng: 55.0618 },
  
  // Asia
  'singapore': { lat: 1.2644, lng: 103.8220 },
  'shanghai': { lat: 31.2304, lng: 121.4737 },
  'hong kong': { lat: 22.2908, lng: 114.1501 },
  'busan': { lat: 35.1028, lng: 129.0403 },
  'tokyo': { lat: 35.6528, lng: 139.8394 },
};

// 🔍 Function to get port coordinates by name
function getPortCoordinates(portName) {
  if (!portName) return null;
  
  const normalized = portName.toLowerCase().trim();
  
  // Direct match
  if (PORT_COORDINATES[normalized]) {
    return PORT_COORDINATES[normalized];
  }
  
  // Partial match (for cases like "Port of Savannah" -> "savannah")
  for (const [key, coords] of Object.entries(PORT_COORDINATES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      console.log(`🎯 Found port match: "${portName}" -> "${key}"`, coords);
      return coords;
    }
  }
  
  console.warn(`⚠️ No coordinates found for port: ${portName}`);
  return null;
}

// Authentication removed - API works without tokens
let currentVehicleVin = "";
let containerMap = null;
let containerMarker = null;
let routeLine = null;
let isUsingRealData = false;
let timeMode = "local";
let nyTimeOffsetMs = 0;
let routeUpdateTimer = null;
let latestRouteData = [];
let latestRouteNormalized = null;
let currentSegmentIdx = 0;
let routeStepsFlat = [];
let currentLegIdx = 0;
let nameToIndexMap = {};
let lastMarkerPos = null;

function calculateProgressBasedOnTime(departureDate, arrivalDate) {
  const now = new Date();
  const departure = new Date(departureDate);
  const arrival = new Date(arrivalDate);

  const totalJourneyTime = arrival - departure;
  const elapsedTime = Math.max(0, now - departure);
  const progress = totalJourneyTime > 0 ? elapsedTime / totalJourneyTime : 0;

  return Math.max(0, Math.min(1, progress)); // Ограничиваем от 0 до 1
}

// ❌ УДАЛЕНО: buildPortTimeline - не используется
// ❌ УДАЛЕНО: getStableSegmentIndex - не используется
// ❌ УДАЛЕНО: interpolateOnRoute - не используется
// ❌ УДАЛЕНО: interpolateOnRouteFallback - не используется

function snapToPolyline(points, lat, lng, mapInstance) {
  try {
    if (!Array.isArray(points) || points.length < 2 || !mapInstance) {
      return { lat, lng };
    }
    const toPoint = (ll) =>
      mapInstance.latLngToLayerPoint(L.latLng(ll.lat, ll.lng));
    const fromPoint = (pt) => mapInstance.layerPointToLatLng(pt);
    const target = toPoint({ lat, lng });
    let bestDistSq = Infinity;
    let bestPoint = null;
    for (let i = 0; i < points.length - 1; i++) {
      const a = toPoint(points[i]);
      const b = toPoint(points[i + 1]);
      const ab = b.subtract(a);
      const at = target.subtract(a);
      const abLenSq = ab.x * ab.x + ab.y * ab.y || 1;
      let t = (at.x * ab.x + at.y * ab.y) / abLenSq;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      const proj = L.point(a.x + ab.x * t, a.y + ab.y * t);
      const dx = target.x - proj.x;
      const dy = target.y - proj.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestPoint = proj;
      }
    }
    const snapped = bestPoint ? fromPoint(bestPoint) : L.latLng(lat, lng);
    return { lat: snapped.lat, lng: snapped.lng };
  } catch (_) {
    return { lat, lng };
  }
}

function moveTowards(from, to, maxMeters, mapInstance) {
  if (!from || !to || !mapInstance) return to || from;
  try {
    const a = L.latLng(from.lat, from.lng);
    const b = L.latLng(to.lat, to.lng);
    const dist = mapInstance.distance(a, b);
    if (!isFinite(dist) || dist <= 0) return to;
    if (dist <= maxMeters) return to;
    const ratio = maxMeters / dist;
    return {
      lat: from.lat + (to.lat - from.lat) * ratio,
      lng: from.lng + (to.lng - from.lng) * ratio,
    };
  } catch (_) {
    return to;
  }
}

function buildRouteSteps(norm) {
  try {
    const steps = [];
    (norm.route || []).forEach((loc, li) => {
      (loc.steps || []).forEach((st) => {
        const d = new Date(st.action_date);
        if (d instanceof Date && !isNaN(d)) {
          steps.push({ city: loc.city, date: d });
        }
      });
    });
    steps.sort((a, b) => a.date - b.date);
    return steps;
  } catch (_) {
    return [];
  }
}

function findCurrentLegIndex(steps, now) {
  if (!Array.isArray(steps) || steps.length < 2) return 0;
  let idx = 0;
  for (let i = 0; i < steps.length - 1; i++) {
    if (now >= steps[i].date && now <= steps[i + 1].date) {
      idx = i;
      break;
    }
    if (now > steps[i + 1].date) {
      idx = i;
    }
  }
  return Math.min(idx, steps.length - 2);
}

function normalizeCityName(name) {
  return String(name || "")
    .toUpperCase()
    .replace(/[,]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getRouteIndexByCity(name) {
  const key = normalizeCityName(name);
  if (
    nameToIndexMap &&
    Object.prototype.hasOwnProperty.call(nameToIndexMap, key)
  ) {
    return nameToIndexMap[key];
  }
  return -1;
}

async function searchVehicleByVin() {
  const inputValue = document.getElementById("numsNew").value.trim();

  if (!inputValue) {
    alert("Please enter a VIN Number");
    return;
  }

  await searchVIN(inputValue);
}

async function searchVIN(vin) {
  try {
    const vehicleData = await fetchVehicleData(vin);
    if (vehicleData.success) {
      openVinContainerModal();
      hideError();
      await displayVehicleInfo(vehicleData);
    } else {
      showError("VIN not found");
    }
  } catch (error) {
    console.error("Search error:", error);

    let errorMessage = "An error occurred while searching. ";

    if (error.name === "TypeError" && error.message.includes("fetch")) {
      errorMessage +=
        "Network connection failed. Please check if the API server is accessible or try opening this page through a web server instead of directly opening the HTML file.";
    } else if (error.message.includes("CORS")) {
      errorMessage +=
        "Cross-origin request blocked. Please use a web server to access this page.";
    } else {
      errorMessage +=
        "Please try again or contact support if the problem persists.";
    }

    showError(errorMessage);
  } finally {
  }
}

// Authentication removed - API now works without tokens

// ❌ ДУБЛИКАТ УДАЛЕН: fetchVehicleData (простая версия)
// ✅ Используется расширенная версия ниже (строка ~853) с auction, photos, destination

// ❌ ДУБЛИКАТ УДАЛЕН: openVinContainerModal (простая версия)
// ✅ Используется версия ниже (строка ~1601) с поддержкой modalContainer

function hideError() {
  document.getElementById("modal-error").classList.add("hidden");
}

function showError(message) {
  document.getElementById("modal-error-message").textContent = message;
  document.getElementById("modal-error").classList.remove("hidden");
}

// ❌ ДУБЛИКАТ ФУНКЦИИ displayVehicleInfo УДАЛЕН - используется версия на строке ~978

// Function to add expand/collapse for long text fields
function addExpandCollapseToFields(container) {
  const MAX_LENGTH = 50; // Character limit before showing "more..."
  
  const fields = container.querySelectorAll('.vehicle-info-field');
  
  fields.forEach(field => {
    // Skip engine field - handled separately to avoid duplicate expand/collapse logic
    if (field.id === 'modal-engine' || field.querySelector('#modal-engine')) return;
    const valueElement = field.querySelector('.field-value');
    if (!valueElement) return;
    
    const fullText = valueElement.textContent.trim();
    
    // Only add expand/collapse if text is longer than MAX_LENGTH
    if (fullText.length > MAX_LENGTH) {
      const truncatedText = fullText.substring(0, MAX_LENGTH);
      
      // Create elements
      const truncatedSpan = document.createElement('span');
      truncatedSpan.className = 'field-value-truncated';
      truncatedSpan.textContent = truncatedText + '... ';
      
      const fullSpan = document.createElement('span');
      fullSpan.className = 'field-value-full';
      fullSpan.textContent = fullText + ' ';
      fullSpan.style.display = 'none';
      
      const moreBtn = document.createElement('span');
      moreBtn.className = 'expand-btn';
      moreBtn.textContent = 'more';
      moreBtn.style.cursor = 'pointer';
      moreBtn.style.color = '#2563eb';
      moreBtn.style.textDecoration = 'underline';
      
      const lessBtn = document.createElement('span');
      lessBtn.className = 'expand-btn';
      lessBtn.textContent = 'less';
      lessBtn.style.cursor = 'pointer';
      lessBtn.style.color = '#2563eb';
      lessBtn.style.textDecoration = 'underline';
      lessBtn.style.display = 'none';
      
      // Add click handlers
      moreBtn.onclick = (e) => {
        e.stopPropagation();
        truncatedSpan.style.display = 'none';
        moreBtn.style.display = 'none';
        fullSpan.style.display = 'inline';
        lessBtn.style.display = 'inline';
      };
      
      lessBtn.onclick = (e) => {
        e.stopPropagation();
        fullSpan.style.display = 'none';
        lessBtn.style.display = 'none';
        truncatedSpan.style.display = 'inline';
        moreBtn.style.display = 'inline';
      };
      
      // Replace content
      valueElement.textContent = '';
      valueElement.appendChild(truncatedSpan);
      valueElement.appendChild(moreBtn);
      valueElement.appendChild(fullSpan);
      valueElement.appendChild(lessBtn);
    }
  });
}

// Функция для проверки всех полей Auction Details и скрытия секции если нет валидных данных
function checkAndHideAuctionDetails() {
  console.log('🔎 checkAndHideAuctionDetails() called at', new Date().toISOString());
  
  const auctionSection = document.getElementById('auction-details-section');
  if (!auctionSection) {
    console.warn('⚠️ auction-details-section element not found!');
    return;
  }
  
  console.log('📊 Current Auction Section display:', auctionSection.style.display);

  // Функция для проверки валидности значения
  const isInvalidValue = (value) => {
    if (!value) return true;
    const cleanValue = value.trim().toLowerCase();
    return cleanValue === 'n/a' || 
           cleanValue === '' || 
           cleanValue === 'auction - n/a' ||
           cleanValue === 'auction-n/a' ||
           cleanValue === 'null' ||
           cleanValue === 'undefined' ||
           cleanValue === 'loading...' ||
           cleanValue === '...';
  };

  // Получаем значения всех полей (ИСКЛЮЧАЕМ Sale Origin из проверки)
  const buyerNumber = document.getElementById('modal-buyer-number')?.textContent?.trim();
  const orderNumber = document.getElementById('modal-order-number')?.textContent?.trim();
  const loadNumber = document.getElementById('modal-load-number')?.textContent?.trim();
  const pickupLocation = document.getElementById('modal-pickup-location')?.textContent?.trim();
  const purchaseDate = document.getElementById('modal-purchase-date')?.textContent?.trim();
  const deliveryBranch = document.getElementById('modal-delivery')?.textContent?.trim();
  const orderStatus = document.getElementById('modal-order-status')?.textContent?.trim();
  const createdAt = document.getElementById('modal-created-at')?.textContent?.trim();
  const saleOrigin = document.getElementById('modal-sale-origin')?.textContent?.trim();

  // Проверяем каждое поле
  const buyerNumberValid = !isInvalidValue(buyerNumber);
  const orderNumberValid = !isInvalidValue(orderNumber);
  const loadNumberValid = !isInvalidValue(loadNumber);
  const pickupLocationValid = !isInvalidValue(pickupLocation);
  const purchaseDateValid = !isInvalidValue(purchaseDate);
  const deliveryBranchValid = !isInvalidValue(deliveryBranch);
  const orderStatusValid = !isInvalidValue(orderStatus);
  const createdAtValid = !isInvalidValue(createdAt);

  // Проверяем, есть ли хотя бы одно валидное значение
  const hasValidData = buyerNumberValid || orderNumberValid || loadNumberValid || 
                       pickupLocationValid || purchaseDateValid || deliveryBranchValid || 
                       orderStatusValid || createdAtValid;

  console.log('🔍 Final Auction Details Check:', {
    saleOrigin: saleOrigin,
    fields: {
      buyerNumber: { value: buyerNumber, valid: buyerNumberValid },
      orderNumber: { value: orderNumber, valid: orderNumberValid },
      loadNumber: { value: loadNumber, valid: loadNumberValid },
      pickupLocation: { value: pickupLocation, valid: pickupLocationValid },
      purchaseDate: { value: purchaseDate, valid: purchaseDateValid },
      deliveryBranch: { value: deliveryBranch, valid: deliveryBranchValid },
      status: { value: orderStatus, valid: orderStatusValid },
      createdAt: { value: createdAt, valid: createdAtValid }
    },
    hasValidData,
    decision: hasValidData ? '✅ SHOW' : '❌ HIDE'
  });
  
  console.log('📊 Valid fields count:', [
    buyerNumberValid, orderNumberValid, loadNumberValid,
    pickupLocationValid, purchaseDateValid, deliveryBranchValid, orderStatusValid, createdAtValid
  ].filter(Boolean).length, 'out of 8');

  // 🎨 УПРАВЛЕНИЕ LAYOUT Vehicle Information
  const vehicleInfoSection = document.getElementById('vehicle-info-container');
  
  if (!vehicleInfoSection) {
    console.error('❌ vehicle-info-container NOT FOUND - cannot apply layout!');
    return;
  }
  
  console.log('🎨 Vehicle Info Container BEFORE update:', {
    exists: true,
    currentDisplay: vehicleInfoSection.style.display,
    currentClasses: vehicleInfoSection.className
  });
  
  if (!hasValidData) {
    // Auction Details скрыты → Vehicle Information ВЕРТИКАЛЬНО
    auctionSection.style.display = 'none';
    vehicleInfoSection.classList.remove('vehicle-info-horizontal');
    vehicleInfoSection.classList.add('vehicle-info-vertical');
    console.log('❌ Auction Details section HIDDEN - no valid data (Sale Origin ignored)');
    console.log('🔄 Vehicle Information → VERTICAL layout');
    
    // ЖЕСТКАЯ МЕРА: Применяем inline стили для гарантии ВЕРТИКАЛЬНОГО layout
    const fieldsContainer = document.getElementById('vehicle-info-fields');
    if (fieldsContainer) {
      fieldsContainer.style.display = 'grid';
      fieldsContainer.style.gridTemplateColumns = 'repeat(2, 1fr)';
      fieldsContainer.style.flexDirection = '';
      fieldsContainer.style.flexWrap = '';
      console.log('   🔧 Applied INLINE GRID styles to #vehicle-info-fields');
    }
  } else {
    // Auction Details показаны → Vehicle Information ГОРИЗОНТАЛЬНО
    auctionSection.style.display = 'block';
    vehicleInfoSection.classList.remove('vehicle-info-vertical');
    vehicleInfoSection.classList.add('vehicle-info-horizontal');
    console.log('✅ Auction Details section SHOWN - has valid data');
    console.log('🔄 Vehicle Information → HORIZONTAL layout');
    
    // ЖЕСТКАЯ МЕРА: Применяем inline стили для гарантии ГОРИЗОНТАЛЬНОГО layout
    const fieldsContainer = document.getElementById('vehicle-info-fields');
    if (fieldsContainer) {
      fieldsContainer.style.display = 'flex';
      fieldsContainer.style.gridTemplateColumns = '';
      fieldsContainer.style.flexDirection = 'row';
      fieldsContainer.style.flexWrap = 'wrap';
      fieldsContainer.style.gap = '0.75rem';
      fieldsContainer.style.alignItems = 'center';
      fieldsContainer.style.fontSize = '0.65rem';
      fieldsContainer.style.lineHeight = '1.2';
      fieldsContainer.style.maxHeight = '3.5rem';
      fieldsContainer.style.overflow = 'hidden';
      console.log('   🔧 Applied INLINE FLEX styles to #vehicle-info-fields');
      
      // Add "more..." functionality for long text
      addExpandCollapseToFields(fieldsContainer);
    }
  }

  // ✅ ГАРАНТИЯ: Vehicle Information всегда видима
  vehicleInfoSection.style.display = 'block';
  
  console.log('🎨 Vehicle Info Container AFTER update:', {
    display: vehicleInfoSection.style.display,
    classes: vehicleInfoSection.className,
    hasHorizontalClass: vehicleInfoSection.classList.contains('vehicle-info-horizontal'),
    hasVerticalClass: vehicleInfoSection.classList.contains('vehicle-info-vertical')
  });

  // 🔧 УПРАВЛЕНИЕ ТЕКСТОМ ENGINE - делегируем в modal-auction.js
  // Вызываем setupEngineExpandCollapse из modal-auction.js если функция доступна
  if (typeof window.setupEngineExpandCollapse === 'function') {
    setTimeout(() => {
      window.setupEngineExpandCollapse();
      console.log('✅ Engine expand/collapse applied via modal-auction.js');
    }, 100);
  }
}


// ❌ ВСЕ ДУБЛИКАТЫ И СТАРЫЕ ФУНКЦИИ УДАЛЕНЫ:
// - interpolateAlongPolyline, interpolateAlongPolylineFallback, animateShip (используются оригиналы ~279-480)
// - displaySeaRouteOnMap (удалена - старая система)
// - loadSeaRouteMap (удалена - не используется, вызывала displaySeaRouteOnMap)
// - ShippingRoutes class (будет удалён ниже)
//
// ✅ АКТИВНАЯ СИСТЕМА: ContainerMapManager + initContainerMapWithData (строка ~2605)

async function fetchVehicleData(vin) {
  try {
    const response = await fetch(`/api/vehicle/${vin}`, {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      mode: "cors",
    });

    if (!response.ok) {
      console.error(
        "Vehicle data response not ok:",
        response.status,
        response.statusText
      );
      return { success: false, message: `HTTP Error: ${response.status}` };
    }

    const vehicleData = await response.json();

    try {
      const auctionResponse = await fetch(
        `https://auctionpics.mtlworld.win/api/photos/${vin}`,
        {
          headers: {
            Accept: "application/json",
          },
          mode: "cors",
        }
      );

      if (auctionResponse.ok) {
        const auctionData = await auctionResponse.json();
        console.log("Auction data received:", auctionData);

        // Сохраняем auction data для проверки наличия данных
        vehicleData.auctionData = auctionData;

        if (vehicleData.data && vehicleData.data.shipment) {
          vehicleData.data.shipment.auction = auctionData.auction || "";
          vehicleData.data.shipment.location_from =
            auctionData.location_from || "";
          vehicleData.data.shipment.location_to = auctionData.location_to || "";
        } else if (vehicleData.shipment) {
          vehicleData.shipment.auction = auctionData.auction || "";
          vehicleData.shipment.location_from = auctionData.location_from || "";
          vehicleData.shipment.location_to = auctionData.location_to || "";
        } else {
          vehicleData.shipment = {
            auction: auctionData.auction || "",
            location_from: auctionData.location_from || "",
            location_to: auctionData.location_to || "",
          };
        }
      } else {
        console.log("Auction API not available, using default auction data");
        vehicleData.auctionData = null;
      }
    } catch (auctionError) {
      console.log("Error fetching auction data:", auctionError);
      vehicleData.auctionData = null;
    }

    try {
      const photosResponse = await fetch(
        `https://auctionpics.mtlworld.win/api/photos/${vin}/photos`,
        {
          headers: {
            Accept: "application/json",
          },
          mode: "cors",
        }
      );

      if (photosResponse.ok) {
        const photosData = await photosResponse.json();
        console.log("Photos data received:", photosData);
        vehicleData.photos = photosData;
      } else {
        console.log("Photos API not available");
        vehicleData.photos = { photo_count: 0, photos: [] };
      }
    } catch (photosError) {
      console.log("Error fetching photos data:", photosError);
      vehicleData.photos = { photo_count: 0, photos: [] };
    }

    try {
      const destinationResponse = await fetch(`/api/destination/${vin}`, {
        headers: {
          Accept: "application/json",
        },
        mode: "cors",
      });

      if (destinationResponse.ok) {
        const destinationData = await destinationResponse.json();
        console.log("Destination data received:", destinationData);
        vehicleData.destination = destinationData;
      } else {
        console.log("Destination API not available");
        vehicleData.destination = {
          success: false,
          message: "Destination data not available",
        };
      }
    } catch (destinationError) {
      console.log("Error fetching destination data:", destinationError);
      vehicleData.destination = {
        success: false,
        message: "Failed to fetch destination data",
      };
    }

    return vehicleData;
  } catch (error) {
    console.error("Fetch vehicle data error:", error);
    return {
      success: false,
      message: "Failed to fetch vehicle data from any endpoint",
    };
  }
}

async function displayVehicleInfo(data) {
  console.log('╔═══════════════════════════════════════════════════════╗');
  console.log('║       displayVehicleInfo() STARTED                    ║');
  console.log('╚═══════════════════════════════════════════════════════╝');
  
  // Проверка timeline контейнера
  const timelineContainer = document.getElementById('modal-timeline-container');
  console.log('🔍 Timeline container check:');
  console.log('  Element exists:', !!timelineContainer);
  if (timelineContainer) {
    console.log('  innerHTML length:', timelineContainer.innerHTML.length);
    console.log('  Has children:', timelineContainer.children.length);
    console.log('  Display style:', timelineContainer.style.display);
    console.log('  Computed display:', window.getComputedStyle(timelineContainer).display);
  }
  
  console.log("Photos in data:", data.photos);
  console.log("Full API response data:", data);



  // Показываем модальное окно через modalContainer
  const modalContainer = document.getElementById("modalContainer");
  if (modalContainer) {
    modalContainer.style.display = "block";
    const modal = modalContainer.querySelector("#vinContainerModal");
    if (modal) {
      modal.style.display = "flex";
      if (window.ModalManager && typeof window.ModalManager.open === 'function') {
        window.ModalManager.open();
        if (typeof window.ModalManager.updateModalOverlayAlignment === 'function') {
          window.ModalManager.updateModalOverlayAlignment();
        }
      } else {
        document.body.style.overflow = "hidden";
      }
    }
  }
  
  // ✅ ГАРАНТИЯ: Vehicle Info всегда видима (старая структура)
  const vehicleInfo = document.getElementById("vehicleInfo");
  if (vehicleInfo) {
    vehicleInfo.style.display = "block";
    console.log("✅ Old vehicleInfo element shown");
  }
  
  // ✅ ГАРАНТИЯ: Vehicle Info container всегда видима (новая структура)
  const vehicleInfoContainer = document.getElementById("vehicle-info-container");
  if (vehicleInfoContainer) {
    vehicleInfoContainer.style.display = "block";
    
    // Детальная проверка DOM
    console.log("✅ New vehicle-info-container element shown");
    console.log("🔍 DOM DEBUG:", {
      element: vehicleInfoContainer,
      parentElement: vehicleInfoContainer.parentElement?.id || vehicleInfoContainer.parentElement?.className,
      grandparentElement: vehicleInfoContainer.parentElement?.parentElement?.id || vehicleInfoContainer.parentElement?.parentElement?.className,
      computedDisplay: window.getComputedStyle(vehicleInfoContainer).display,
      visibility: window.getComputedStyle(vehicleInfoContainer).visibility,
      opacity: window.getComputedStyle(vehicleInfoContainer).opacity,
      offsetWidth: vehicleInfoContainer.offsetWidth,
      offsetHeight: vehicleInfoContainer.offsetHeight,
      innerHTML_length: vehicleInfoContainer.innerHTML.length
    });
    
    // Проверка родителя
    const parent = vehicleInfoContainer.parentElement;
    if (parent) {
      console.log("🔍 PARENT DEBUG:", {
        parentDisplay: window.getComputedStyle(parent).display,
        parentVisibility: window.getComputedStyle(parent).visibility
      });
    }
    
    // 🎯 СКРОЛЛ к Vehicle Information чтобы был виден
    setTimeout(() => {
      vehicleInfoContainer.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start',
        inline: 'nearest'
      });
      console.log('📜 Scrolled to vehicle-info-container');
    }, 300);
  } else {
    console.error("❌ vehicle-info-container element NOT FOUND in DOM!");
  }

  const vehicleData = data.data || data;
  const specs = vehicleData.specifications || {};
  const title =
    `${specs.year || ""} ${specs.make || ""} ${specs.model || ""}`.trim() ||
    "Unknown Vehicle";

  currentVehicleVin = vehicleData.vin || "";
  window.latestVehicleSpecs = specs;
  window.latestVehicleVin = currentVehicleVin;

  // Update Shipment Details header with VIN and vehicle info
  const modalVin = document.getElementById("modal-vin");
  const modalSpecs = document.getElementById("modal-specs");
  
  console.log('📋 Updating Shipment Details header:', {
    modalVin: !!modalVin,
    modalSpecs: !!modalSpecs,
    vin: currentVehicleVin,
    specs: specs,
    year: specs.year,
    make: specs.make,
    model: specs.model
  });
  
  if (modalVin && currentVehicleVin) {
    modalVin.textContent = currentVehicleVin;
    console.log('✅ modal-vin set to:', currentVehicleVin);
  }
  if (modalSpecs) {
    const s = vehicleData.specifications || {};
    const upper = (v) => (typeof v === "string" ? v.toUpperCase() : v);
    const year = s.year || "";
    const make = s.make ? upper(s.make) : "";
    const model = s.model ? upper(s.model) : "";
    
    const specsText = [year, make, model].filter(Boolean).join(" ");
    modalSpecs.textContent = specsText;
    console.log('✅ modal-specs set to:', specsText);
  }

  const orderStatusVin = document.getElementById("orderStatusVin");
  if (orderStatusVin && currentVehicleVin) {
    orderStatusVin.textContent = currentVehicleVin;
  }
  const orderStatusSpecs = document.getElementById("orderStatusSpecs");
  if (orderStatusSpecs) {
    const s = vehicleData.specifications || {};
    const upper = (v) => (typeof v === "string" ? v.toUpperCase() : v);
    const make = s.make
      ? `<span class="spec-make">${upper(s.make)}</span>`
      : "";
    const model = s.model
      ? `<span class="spec-model">${upper(s.model)}</span>`
      : "";
    const year = s.year ? `<span class="spec-year">${s.year}</span>` : "";

    orderStatusSpecs.innerHTML = [year, make, model].filter(Boolean).join(" ");
  }

  const location = vehicleData.location || {};
  const shipment = vehicleData.shipment || {};
  window.latestShipment = shipment;
  // expose vehicle globally so renderShipmentTimeline can read dates when building the dynamic timeline
  window.latestVehicle = vehicleData;
  // expose order status if present
  try {
    window.latestOrderStatus = vehicleData.order_status || data.order_status || {};
    console.log('🔁 modal-functions: window.latestOrderStatus set (from vehicleData/data):', window.latestOrderStatus);
  } catch (e) {
    window.latestOrderStatus = window.latestOrderStatus || {};
    console.warn('🔁 modal-functions: failed to set window.latestOrderStatus; using existing', e);
  }
  console.log("🚢 Full shipment data:", shipment);
  console.log("🚢 Shipment data:", {
    originPort: shipment.originPort,
    destinationPort: shipment.destinationPort,
    departureDate: shipment.departureDate,
    arrivalDate: shipment.arrivalDate,
    carrierOut: shipment.carrierOut,
    container: shipment.container,
  });
  const parkingDetails = vehicleData.parkingDetails || {};
  let status = "On Hand";

  console.log("Status debug:", {
    "parkingDetails.status": parkingDetails.status,
    "shipment.status": shipment.status,
    "location.status": location.status,
    "data.status": data.status,
    "data.trackingStatus": data.trackingStatus,
  });

  if (
    parkingDetails.status &&
    parkingDetails.status !== "Unknown" &&
    parkingDetails.status.trim() !== ""
  ) {
    status = parkingDetails.status;
    console.log("Using parkingDetails.status:", status);
  } else if (
    shipment.status &&
    shipment.status !== "Unknown" &&
    shipment.status.trim() !== ""
  ) {
    status = shipment.status;
    console.log("Using shipment.status:", status);
  } else if (
    location.status &&
    location.status !== "Unknown" &&
    location.status.trim() !== ""
  ) {
    status = location.status;
    console.log("Using location.status:", status);
  } else if (
    data.status &&
    data.status !== "Unknown" &&
    data.status.trim() !== ""
  ) {
    status = data.status;
    console.log("Using data.status:", status);
  } else if (
    data.trackingStatus &&
    data.trackingStatus !== "Unknown" &&
    data.trackingStatus.trim() !== ""
  ) {
    status = data.trackingStatus;
    console.log("Using data.trackingStatus:", status);
  }

  // 🎯 Рендерим timeline с текущим статусом
  renderShipmentTimeline(status);

  const vehicleDetails = document.getElementById("vehicleDetails");
  // Update old structure only if it exists (for backward compatibility)
  if (vehicleDetails) {
    console.log("Vehicle details element:", vehicleDetails);
    console.log("Specs data:", specs);

    vehicleDetails.innerHTML = `
            <div class="info-row"><strong>Make:</strong><span>${specs.make || ""
      }</span></div>
            <div class="info-row"><strong>Model:</strong><span>${specs.model || ""
      }</span></div>
            <div class="info-row"><strong>Year:</strong><span>${specs.year || ""
      }</span></div>
            <div class="info-row"><strong>Color:</strong><span>${specs.color || ""
      }</span></div>
            <div class="info-row"><strong>Body Type:</strong><span>${specs.bodyType || ""
      }</span></div>
            <div class="info-row"><strong>Engine:</strong><span>${specs.engineType || ""
      }</span></div>
            <div class="info-row"><strong>VIN:</strong><span>${currentVehicleVin}</span></div>
            <div class="info-row"><strong>Title Number:</strong><span>${specs.titleNumber || ""
      }</span></div>
            <div class="info-row"><strong>Title State:</strong><span>${specs.titleState || ""
      }</span></div>
            <div class="info-row"><strong>Country:</strong><span>${specs.country || ""
      }</span></div>
        `;

    console.log("Vehicle details HTML set");
  }

  const formatDate = (value) => {
    if (value === null || typeof value === 'undefined' || value === '') return '';
    try {
      let date = null;
      if (value instanceof Date) {
        date = value;
      } else if (typeof value === 'number') {
        date = new Date(value);
      } else if (typeof value === 'string') {
        const s = value.trim();
        // Try matching MM.DD.YY or MM.DD.YYYY
        const mdy = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);
        if (mdy) {
          let mm = parseInt(mdy[1], 10);
          let dd = parseInt(mdy[2], 10);
          let yy = parseInt(mdy[3], 10);
          if (yy < 100) {
            // Assume 2000+ for two-digit years (e.g., 25 -> 2025)
            yy += 2000;
          }
          date = new Date(yy, mm - 1, dd);
        } else {
          // Fallback: try creating a Date from ISO or other formats
          // Replace '-' with '/' to improve cross-browser parsing for YYYY-MM-DD
          const normalized = s.replace(/-/g, '/');
          date = new Date(normalized);
        }
      }

      if (!date || isNaN(date.getTime())) {
        // If not parseable, return the original string (fallback)
        return value;
      }

      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const year = String(date.getFullYear()).slice(-2);
      return `${month}/${day}/${year}`;
    } catch (e) {
      return value;
    }
  };

  // Expose as window.formatDate so other modules can use it
  try { window.formatDate = formatDate; } catch (e) { /* ignore */ }

  const formatDateTime = (dateString) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch (e) {
      return dateString;
    }
  };

  const departureDate = formatDate(shipment.departureDate);
  const arrivalDate = formatDate(shipment.arrivalDate);

  console.log("Timeline dates debug:", {
    "data.createdAt": data.createdAt,
    "data.updatedAt": data.updatedAt,
    "shipment.departureDate": shipment.departureDate,
    "shipment.arrivalDate": shipment.arrivalDate,
  });

  const vin = vehicleData.vin || "";
  if (vin) {
    console.log("Updating photo section for VIN:", vin);
    const originPort = shipment.originPort || "";
    updatePhotoSection(vin, originPort);
  }

  // Обновляем timeline даты
  const newDateEl = document.getElementById("modal-newDate");
  const receivedDateEl = document.getElementById("modal-receivedDate");
  const sailDateEl = document.getElementById("modal-sailDate");
  const arriveDateEl = document.getElementById("modal-arriveDate");

  // Prefer order_status stage dates if present (API), otherwise fallback
  const latestOrderStatusLocal = window.latestOrderStatus || vehicleData.order_status || {};
  const auctionStageDate = latestOrderStatusLocal?.stages?.auction?.date || vehicleData.auction?.purchaseDate || '';
  const receivedStageDate = latestOrderStatusLocal?.stages?.received?.date || vehicleData.createdAt || '';
  const loadedStageDate = latestOrderStatusLocal?.stages?.loaded?.date || shipment.departureDate || '';
  const transitStageDate = latestOrderStatusLocal?.stages?.in_transit?.date || '';
  const arriveStageDate = latestOrderStatusLocal?.stages?.arrive?.date || shipment.arrivalDate || '';

  // Auction Date - show raw stage values (no formatting)
  if (newDateEl) {
    newDateEl.textContent = auctionStageDate || "N/A";
  }

  // Received Date - prefer raw stage date else vehicle createdAt raw
  if (receivedDateEl) {
    receivedDateEl.textContent = receivedStageDate || vehicleData.createdAt || 'N/A';
  }

  if (sailDateEl) sailDateEl.textContent = loadedStageDate || shipment.departureDate || 'N/A';
  if (arriveDateEl) arriveDateEl.textContent = arriveStageDate || shipment.arrivalDate || 'N/A';

  const inTransitElem = document.getElementById("modal-inTransitDate");
  if (inTransitElem) {
    if (transitStageDate) {
      inTransitElem.textContent = transitStageDate || '';
    } else if (shipment.departureDate) {
      inTransitElem.textContent = shipment.departureDate || '';
    } else {
      inTransitElem.textContent = "";
    }
  }

  // Обновляем новые поля в modal-only.html структуре

  // Sale Origin fields
  const modalSaleOrigin = document.getElementById("modal-sale-origin");
  const modalAuctionData = document.getElementById("modal-auction-data");
  if (modalSaleOrigin) {
    const auctionName = vehicleData.auction?.name || shipment.auction || "N/A";
    const locationFrom =
      shipment.location_from || vehicleData.auction?.location || "";
    modalSaleOrigin.textContent = locationFrom
      ? `Auction - ${auctionName} - ${locationFrom}`
      : `Auction - ${auctionName}`;
  }
  if (modalAuctionData) {
    const purchaseDate =
      formatDateTime(vehicleData.auction?.purchaseDate) || "";
    const lotNumber = vehicleData.auction?.lotNumber || "";
    if (purchaseDate && lotNumber) {
      modalAuctionData.textContent = `${purchaseDate}, Lot #${lotNumber}`;
    } else if (purchaseDate) {
      modalAuctionData.textContent = purchaseDate;
    } else if (lotNumber) {
      modalAuctionData.textContent = `Lot #${lotNumber}`;
    } else {
      modalAuctionData.textContent = "N/A";
    }
  }

  // Vehicle Information section - Color, Body Type, Engine
  const modalColor = document.getElementById("modal-color");
  const modalBodyType = document.getElementById("modal-body-type");
  const modalEngine = document.getElementById("modal-engine");
  const modalPurchaseDate = document.getElementById("modal-purchase-date");

  // Purchase Date (will be updated later if order data loads)
  if (modalPurchaseDate) {
    const purchaseDate = vehicleData.auction?.purchaseDate;
    modalPurchaseDate.textContent = purchaseDate ? formatDateTime(purchaseDate) : "N/A";
  }

  console.log('🎨 Filling Vehicle Information fields:', {
    color: specs.color,
    bodyType: specs.bodyType,
    engine: specs.engineType || specs.engine,
    elements: {
      modalColor: !!modalColor,
      modalBodyType: !!modalBodyType,
      modalEngine: !!modalEngine
    }
  });

  if (modalColor) {
    modalColor.textContent = specs.color || "N/A";
    console.log('✅ modal-color set to:', modalColor.textContent);
  }
  if (modalBodyType) {
    modalBodyType.textContent = specs.bodyType || "N/A";
    console.log('✅ modal-body-type set to:', modalBodyType.textContent);
  }
  if (modalEngine) {
    const engineText = specs.engineType || specs.engine || "N/A";
    const engineTextEl = document.getElementById('modal-engine-text');
    const engineMoreEl = document.getElementById('modal-engine-more');
    
    if (engineTextEl && engineMoreEl) {
      const maxLength = 40; // Increase truncation length for Engine text so it remains readable
      
      if (engineText.length > maxLength) {
        let isExpanded = false;
        engineTextEl.textContent = engineText.substring(0, maxLength) + '...';
        engineMoreEl.style.display = 'inline';
        
        // Клик на "more..."
        engineMoreEl.onclick = () => {
          if (!isExpanded) {
            engineTextEl.textContent = engineText;
            engineMoreEl.textContent = '...less';
            isExpanded = true;
          } else {
            engineTextEl.textContent = engineText.substring(0, maxLength) + '...';
            engineMoreEl.textContent = 'more...';
            isExpanded = false;
          }
        };
      } else {
        engineTextEl.textContent = engineText;
        engineMoreEl.style.display = 'none';
      }
    } else {
      // Старая логика для совместимости
      modalEngine.setAttribute('data-full-text', engineText);
      modalEngine.textContent = engineText;
    }
    console.log('✅ modal-engine set to:', engineText.substring(0, 60));
  }

  // Delivery Branch field
  const modalDeliveryBranch = document.getElementById("modal-delivery");
  if (modalDeliveryBranch) {
    // Try multiple data sources for delivery branch
    const deliveryBranch =
      shipment.location_to ||
      shipment.branch ||
      vehicleData.auction?.placeOfDelivery ||
      vehicleData.auction?.branch ||
      data.destination?.data?.destination ||
      data.destination?.data?.location ||
      data.destination?.data?.city ||
      "N/A";

    console.log("🏢 Delivery Branch data:", {
      "shipment.location_to": shipment.location_to,
      "shipment.branch": shipment.branch,
      "vehicleData.auction?.placeOfDelivery": vehicleData.auction?.placeOfDelivery,
      "vehicleData.auction?.branch": vehicleData.auction?.branch,
      "data.destination?.data": data.destination?.data,
      "FINAL VALUE DISPLAYED": deliveryBranch
    });

    modalDeliveryBranch.textContent = deliveryBranch;

    // Visual highlight if it's still N/A
    if (deliveryBranch === "N/A") {
      console.warn("⚠️ Delivery Branch is N/A - no data found in any source");
      modalDeliveryBranch.style.color = "#dc2626"; // red color
    } else {
      console.log("✅ Delivery Branch set to:", deliveryBranch);
      modalDeliveryBranch.style.color = ""; // reset to default
    }
  }

  // Shipping Details fields
  const modalOriginPort = document.getElementById("modal-origin-port");
  const modalDestPort = document.getElementById("modal-dest-port");
  const modalContainerEl = document.getElementById("modal-container");
  const modalBooking = document.getElementById("modal-booking");
  const modalDeparture = document.getElementById("modal-departure");
  const modalArrival = document.getElementById("modal-arrival");
  const modalCarrier = document.getElementById("modal-carrier");
  const modalCurrentStatus = document.getElementById("modal-current-status");

  if (modalOriginPort)
    modalOriginPort.textContent = shipment.originPort || "N/A";
  if (modalDestPort)
    modalDestPort.textContent = shipment.destinationPort || "N/A";
  if (modalContainerEl) {
    modalContainerEl.textContent = shipment.container || "N/A";
    if (shipment.container && shipment.container !== "N/A") {
      modalContainerEl.style.cursor = "pointer";
      modalContainerEl.style.color = "#2563eb";
      modalContainerEl.style.textDecoration = "underline";
      modalContainerEl.onclick = () => {
        // Scroll to ship tracking map anchor
        const mapAnchor = document.getElementById("ship-tracking-anchor");
        if (mapAnchor) {
          mapAnchor.scrollIntoView({ behavior: "smooth", block: "start" });
          console.log('📍 Scrolled to ship tracking map');
        }
      };
    }
  }
  if (modalBooking) modalBooking.textContent = shipment.booking || "N/A";
  if (modalDeparture)
    modalDeparture.textContent =
      formatDateTime(shipment.departureDate) || "N/A";
  if (modalArrival)
    modalArrival.textContent = formatDateTime(shipment.arrivalDate) || "N/A";
  if (modalCarrier) modalCarrier.textContent = shipment.carrierOut || "N/A";
  if (modalCurrentStatus) {
    modalCurrentStatus.textContent = status;
    modalCurrentStatus.className = status.toLowerCase().includes("transit")
      ? "text-green-600"
      : "text-blue-600";
  }

  // Update progress bar based on current status
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📍 displayVehicleInfo: About to call updateShipmentProgress');
  console.log('📍 Status being passed:', status);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  updateShipmentProgress(status);

  // Обновляем старую структуру для обратной совместимости (если элементы существуют)
  const shipmentDetails = document.getElementById("shipmentDetails");
  if (shipmentDetails) {
    shipmentDetails.innerHTML = `
            <div class="info-row"><strong>Origin Port:</strong><span>${shipment.originPort || "Savannah"
      }</span></div>
            <div class="info-row"><strong>Destination Port:</strong><span>${shipment.destinationPort || "Klaipeda"
      }</span></div>
            <div class="info-row"><strong>Container:</strong><span ${shipment.container && shipment.container !== "N/A" 
      ? `onclick="loadContainerTracking('${shipment.container}'); setTimeout(() => { const shipTrackingSection = document.getElementById('ship-tracking-section'); if (shipTrackingSection && shipTrackingSection.style.display !== 'none') { shipTrackingSection.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 500);" style="cursor: pointer; color: #2563eb; text-decoration: underline;"` 
      : 'style="color: #6b7280;"'
      }>${shipment.container || "N/A"
      }</span></div>
            <div class="info-row"><strong>Booking:</strong><span>${shipment.booking || "N/A"
      }</span></div>
            <div class="info-row"><strong>Departure:</strong><span>${formatDateTime(shipment.departureDate) || "N/A"
      }</span></div>
            <div class="info-row"><strong>Arrival:</strong><span>${formatDateTime(shipment.arrivalDate) || "N/A"
      }</span></div>
            <div class="info-row"><strong>Carrier:</strong><span>${shipment.carrierOut || "N/A"
      }</span></div>
            <div class="info-row"><strong>Vessel Name:</strong><span>${shipment.name || "N/A"
      }</span></div>
            <div class="info-row"><strong>Current Status:</strong><span class="${status.toLowerCase().includes("transit")
        ? "text-green-600"
        : "text-blue-600"
      }">${status}</span></div>
            <div class="info-row"><strong>Terminal:</strong><span>${vehicleData.auction?.terminal || "N/A"
      }</span></div>
            <div class="info-row"><strong>Place of Delivery:</strong><span>${vehicleData.auction?.placeOfDelivery || "N/A"
      }</span></div>
        `;

    // Добавляем обработчик клика для контейнера
    if (shipment.container) {
      const containerElement = shipmentDetails.querySelector(
        '[onclick*="loadContainerTracking"]'
      );
      if (containerElement) {
        containerElement.style.cursor = "pointer";
        containerElement.style.color = "#2563eb";
        containerElement.style.textDecoration = "underline";
      }
    }
  }

  // Автоматически загружаем трекинг контейнера если есть валидный номер
  console.log('🚢 Container check:', {
    container: shipment.container,
    isValid: !!(shipment.container && shipment.container !== "N/A"),
    willLoad: !!(shipment.container && shipment.container !== "N/A")
  });
  
  if (shipment.container && shipment.container !== "N/A") {
    console.log('✅ Will load container tracking in 1000ms for:', shipment.container);
    setTimeout(() => {
      console.log('🔄 Calling loadContainerTracking now...');
      loadContainerTracking(shipment.container);
    }, 1000);
  } else {
    console.warn('❌ Container not available, will hide ship tracking section');
    // Если контейнер недоступен, скрываем секцию с картой
    setTimeout(() => {
      showContainerNotAvailableMessage();
    }, 500);
  }

  // Загружаем данные заказа из dispatch API
  if (currentVehicleVin) {
    setTimeout(() => {
      loadOrderData(currentVehicleVin);
    }, 300); // Уменьшено с 500ms до 300ms чтобы быстрее стартовать
  }

  // Морской маршрут загружается автоматически в loadContainerTracking
  // Не нужно вызывать loadSeaRouteMap здесь, чтобы избежать дублирования карты

  // Обновляем Sale Origin Details (старая структура, для обратной совместимости)
  const saleOriginDetails = document.getElementById("saleOriginDetails");
  if (saleOriginDetails) {
    let saleOriginHTML = `
            <div class="info-row"><strong>Sale Origin:</strong><span>Auction - ${vehicleData.auction?.name || shipment.auction || "N/A"
      } - ${shipment.location_from || "N/A"}</span></div>
            <div class="info-row"><strong>Auction Location:</strong><span>${vehicleData.auction?.location || "N/A"
      }</span></div>
            <div class="info-row"><strong>Purchase Date:</strong><span>${formatDateTime(vehicleData.auction?.purchaseDate) || "N/A"
      }</span></div>
            <div class="info-row"><strong>Payment Date:</strong><span>${formatDateTime(vehicleData.auction?.paymentDate) || "N/A"
      }</span></div>
            <div class="info-row"><strong>Lot Number:</strong><span>${vehicleData.auction?.lotNumber || "N/A"
      }</span></div>
        `;

    if (data.destination && data.destination.success && data.destination.data) {
      const dest = data.destination.data;
      saleOriginHTML += `
                <div class="info-row"><strong>Final Destination:</strong><span>${dest.destination || dest.location || dest.city || ""
        }</span></div>
                <div class="info-row"><strong>Destination Port:</strong><span>${dest.port || dest.port_name || ""
        }</span></div>
                <div class="info-row"><strong>Destination Country:</strong><span>${dest.country || ""
        }</span></div>
            `;
    }

    saleOriginDetails.innerHTML = saleOriginHTML;
  }

  // Обновляем Delivery Branch Details (старая структура, для обратной совместимости)
  const deliveryBranchDetails = document.getElementById(
    "deliveryBranchDetails"
  );
  if (deliveryBranchDetails) {
    // Try multiple data sources
    const deliveryBranch =
      shipment.location_to ||
      shipment.branch ||
      vehicleData.auction?.placeOfDelivery ||
      vehicleData.auction?.branch ||
      data.destination?.data?.destination ||
      data.destination?.data?.location ||
      data.destination?.data?.city ||
      "N/A";

    const portOfDischarge =
      vehicleData.auction?.portOfDischarge ||
      shipment.destinationPort ||
      data.destination?.data?.port ||
      "N/A";

    const portOfDelivery =
      vehicleData.auction?.portOfDelivery ||
      shipment.destinationPort ||
      "N/A";

    deliveryBranchDetails.innerHTML = `
            <div class="info-row"><strong>Delivery to Branch:</strong><span>${deliveryBranch}</span></div>
            <div class="info-row"><strong>Port of Discharge:</strong><span>${portOfDischarge}</span></div>
            <div class="info-row"><strong>Port of Delivery:</strong><span>${portOfDelivery}</span></div>
        `;
  }

  // Обновляем информацию о контейнере в боковой панели (начальные данные из shipment)
  const modalCarrierEx = document.getElementById("modal-carrier-ex");
  const modalContainerEx = document.getElementById("modal-container-ex");
  if (modalCarrierEx)
    modalCarrierEx.textContent = shipment.carrierOut || "Loading...";
  if (modalContainerEx)
    modalContainerEx.textContent = shipment.container || "Loading...";

  console.log("All details updated successfully");

  const modal = document.getElementById("vinContainerModal");
  if (modal) {
    modal.scrollTop = 0;
  }

  // ✅ УЛУЧШЕННАЯ СИСТЕМА: Вызываем checkAndHideAuctionDetails после ВСЕХ асинхронных загрузок
  // Первая быстрая проверка (на основе уже загруженных данных)
  setTimeout(() => {
    console.log('🔄 Initial auction details check...');
    checkAndHideAuctionDetails();
  }, 100);

  // ❌ УДАЛЕНО: Множественные проверки с задержками (вызывали мигание)
  // ✅ Проверка происходит ОДИН РАЗ после загрузки loadOrderData()
}

function formatDateTime(dateString) {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = String(date.getFullYear()).slice(-2);
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  } catch (e) {
    return dateString;
  }
}

// Функция для создания и отображения timeline
function renderShipmentTimeline(status) {
  const callId = 'RST-' + Date.now();
  console.log('\n╔═══════════════════════════════════════════════════════╗');
  console.log('║     renderShipmentTimeline() CALLED                   ║');
  console.log('║     Call ID:', callId, '                              ║');
  console.log('╚═══════════════════════════════════════════════════════╝');
  console.log('📊 Input status:', status);
  console.log('📞 Called from:');
  console.trace();
  
  const timelineContainer = document.getElementById('modal-timeline-container');
  const modalTimelineMissing = !timelineContainer;
  console.log('🔍 Timeline container lookup:', !!timelineContainer);
  if (modalTimelineMissing) {
    console.warn('⚠️ modal-timeline-container NOT FOUND. Will update footer timeline elements only.');
    console.error('Available elements with "timeline" in ID:');
    document.querySelectorAll('[id*="timeline"]').forEach(el => {
      console.error('  Found:', el.id, el.tagName);
    });
  } else {
    console.log('✅ Timeline container found');
  }
  console.log('📦 BEFORE renderShipmentTimeline [' + callId + ']:');
  console.log('  Current innerHTML length:', timelineContainer.innerHTML.length);
  console.log('  Current HTML preview:', timelineContainer.innerHTML.substring(0, 200));
  console.log('  Has modal-progress-auction-circle?', !!document.getElementById('modal-progress-auction-circle'));
  console.log('  Has modal-progress-transit-circle?', !!document.getElementById('modal-progress-transit-circle'));

  const statusLower = (status || "").toLowerCase();
  console.log('📊 Status lowercase:', statusLower);
  
  // Определяем какой этап активный
  let currentStage = 0;
  console.log('🎯 Determining current stage...');
  
  if (statusLower.includes('arrived') || statusLower.includes('at destination') || statusLower.includes('atdestination') || statusLower.includes('delivered')) {
    currentStage = 4;
    console.log('  ✅ Matched: ARRIVED (stage 4)');
  } else if (statusLower.includes('transit') || statusLower.includes('shipping') || statusLower.includes('voyage')) {
    currentStage = 3;
    console.log('  ✅ Matched: IN TRANSIT (stage 3)');
  } else if (statusLower.includes('loaded') || statusLower.includes('departed')) {
    currentStage = 2;
    console.log('  ✅ Matched: LOADED (stage 2)');
  } else if (statusLower.includes('received') || statusLower.includes('on hand') || statusLower.includes('picked')) {
    currentStage = 1;
    console.log('  ✅ Matched: RECEIVED (stage 1)');
  } else {
    console.log('  ⚠️ No match, defaulting to AUCTION (stage 0)');
  }
  
  console.log('🎯 Final currentStage:', currentStage);

  // determine dates from the latest data available in window.latestShipment / window.latestVehicle
  const latestShipment = window.latestShipment || {};
  const latestVehicle = window.latestVehicle || {};
  const latestOrderStatus = window.latestOrderStatus || latestVehicle.order_status || {};
  console.log('🔎 latestOrderStatus for timeline:', latestOrderStatus);

  const getStageDate = (stageName) => {
    try {
      const d = latestOrderStatus?.stages?.[stageName]?.date;
      if (d) return (typeof window.formatDate === 'function') ? window.formatDate(d) : d;
      return '';
    } catch (e) {
      return '';
    }
  };

  // Use order_status stage dates when available, otherwise fallback to vehicle/shipment fields
  const purchaseStageRaw = latestOrderStatus?.stages?.auction?.date;
  const purchaseFallback = latestVehicle.auction?.purchaseDate;
  const purchaseDateVal = (purchaseStageRaw ? ((typeof window.formatDate === 'function') ? window.formatDate(purchaseStageRaw) : purchaseStageRaw) : ((typeof window.formatDate === 'function') ? window.formatDate(purchaseFallback) : purchaseFallback)) || '';

  const receivedStageRaw = latestOrderStatus?.stages?.received?.date;
  const receivedFallback = latestVehicle.createdAt;
  const receivedDateVal = (receivedStageRaw ? ((typeof window.formatDate === 'function') ? window.formatDate(receivedStageRaw) : receivedStageRaw) : ((typeof window.formatDate === 'function') ? window.formatDate(receivedFallback) : receivedFallback)) || '';

  const loadedStageRaw = latestOrderStatus?.stages?.loaded?.date;
  const loadedFallback = latestShipment.departureDate;
  const sailDateVal = (loadedStageRaw ? ((typeof window.formatDate === 'function') ? window.formatDate(loadedStageRaw) : loadedStageRaw) : ((typeof window.formatDate === 'function') ? window.formatDate(loadedFallback) : loadedFallback)) || '';

  const arriveStageRaw = latestOrderStatus?.stages?.arrive?.date;
  const arriveFallback = latestShipment.arrivalDate;
  const arriveDateVal = (arriveStageRaw ? ((typeof window.formatDate === 'function') ? window.formatDate(arriveStageRaw) : arriveStageRaw) : ((typeof window.formatDate === 'function') ? window.formatDate(arriveFallback) : arriveFallback)) || '';

  const transitStageRaw = latestOrderStatus?.stages?.in_transit?.date;
  let inTransitDateVal = getStageDate('in_transit');
  if (!inTransitDateVal) {
    if (statusLower.includes('transit')) {
      inTransitDateVal = (typeof window.formatDate === 'function') ? window.formatDate(new Date().toISOString()) : '';
    } else if (latestShipment.departureDate) {
      inTransitDateVal = sailDateVal;
    }
  }

  console.log('📅 Computed timeline dates:', {
    purchaseDateVal,
    purchaseStageRaw,
    purchaseFallback,
    receivedDateVal,
    receivedStageRaw,
    receivedFallback,
    sailDateVal,
    loadedStageRaw,
    loadedFallback,
    inTransitDateVal,
    arriveDateVal,
    arriveStageRaw,
    arriveFallback
  });

  const stages = [
    { id: 'auction', name: 'Auction', icon: 'fas fa-gavel', date: '' },
    { id: 'received', name: 'Received', icon: 'fas fa-warehouse', date: '' },
    { id: 'loaded', name: 'Loaded', icon: 'fas fa-box-open', date: '' },
    { id: 'transit', name: 'In Transit', icon: 'fas fa-shipping-fast', date: '' },
    { id: 'arrived', name: 'Arrived', icon: 'fas fa-flag-checkered', date: '' }
  ];

  // Создаем HTML для timeline
  let timelineHTML = `
    <div class="flex items-center justify-between px-8 py-6  rounded-lg">
  `;

  stages.forEach((stage, index) => {
    const isCompleted = index < currentStage;
    const isCurrent = index === currentStage;
    const isFuture = index > currentStage;

    console.log(`\n🔨 Generating HTML for stage ${index} (${stage.name}):`);
    console.log(`  currentStage: ${currentStage}`);
    console.log(`  isCompleted (${index} < ${currentStage}): ${isCompleted}`);
    console.log(`  isCurrent (${index} === ${currentStage}): ${isCurrent}`);
    console.log(`  isFuture (${index} > ${currentStage}): ${isFuture}`);

    const circleClass = isCompleted ? 'bg-green-500' : 
                        isCurrent ? 'bg-blue-500 animate-pulse' : 
                        'bg-gray-300';
    
    const iconClass = (isCompleted || isCurrent) ? 'text-white' : 'text-gray-500';
    const labelClass = isCompleted ? 'text-green-700' : 
                       isCurrent ? 'text-blue-600 font-bold' : 
                       'text-gray-500';
    const lineClass = isCompleted ? 'bg-green-500' : 'bg-gray-300';

    console.log(`  ➡️ circleClass: ${circleClass}`);
    console.log(`  ➡️ iconClass: ${iconClass}`);
    console.log(`  ➡️ labelClass: ${labelClass}`);

    // map stage id to the date element and pick the right formatted date value
    let mappedDateId = '';
    let mappedDateVal = '';
  switch (stage.id) {
      case 'auction':
        mappedDateId = 'newDate';
        mappedDateVal = purchaseStageRaw || purchaseFallback || '';
        break;
      case 'received':
        mappedDateId = 'receivedDate';
        mappedDateVal = receivedStageRaw || receivedFallback || '';
        break;
      case 'loaded':
        // 'Loaded' uses the shipment departure date (sail date)
        mappedDateId = 'sailDate';
        mappedDateVal = loadedStageRaw || loadedFallback || '';
        break;
      case 'transit':
        mappedDateId = 'inTransitDate';
        mappedDateVal = transitStageRaw || latestShipment.departureDate || latestShipment.arrivalDate || '';
        break;
      case 'arrived':
        mappedDateId = 'arriveDate';
        mappedDateVal = arriveStageRaw || arriveFallback || '';
        break;
    }

    timelineHTML += `
      <div class="flex flex-col items-center flex-1">
        <div id="modal-progress-${stage.id}-circle" class="w-10 h-10 rounded-full ${circleClass} flex items-center justify-center z-10 shadow-md">
          <i class="${stage.icon} ${iconClass}"></i>
        </div>
        <div class="text-center mt-1">
          <div id="modal-progress-${stage.id}-label" class="text-xs font-medium ${labelClass}">${stage.name}</div>
          <p id="modal-${mappedDateId}" class="text-xs text-gray-500 mt-0.5">${mappedDateVal || 'N/A'}</p>
        </div>
      </div>
    `;

    // Добавляем линию между этапами (кроме последнего)
    if (index < stages.length - 1) {
      timelineHTML += `
        <div class="flex-1 relative" style="margin-top: -2rem;">
    <div id="modal-progress-line-${index + 1}" class="h-1 w-full ${lineClass}"></div>
        </div>
      `;
    }
  });

  timelineHTML += `</div>`;
  
  console.log('📝 Generated HTML length:', timelineHTML.length);
  console.log('📝 HTML preview (first 500 chars):', timelineHTML.substring(0, 500));
  console.log('📝 HTML for In Transit circle:', timelineHTML.match(/modal-progress-transit-circle.*?<\/div>/)?.[0]);
  
  if (!modalTimelineMissing) {
    console.log('🔄 Setting innerHTML in renderShipmentTimeline [' + callId + ']...');
    timelineContainer.innerHTML = timelineHTML;
    console.log('✅ innerHTML set successfully by renderShipmentTimeline [' + callId + ']');
  } else {
    console.log('ℹ️ modal timeline missing; skipping modal innerHTML set.');
  }
  console.log('📦 AFTER renderShipmentTimeline [' + callId + ']:');
  console.log('  innerHTML length:', timelineContainer.innerHTML.length);
  console.log('  Children count:', timelineContainer.children.length);
  console.log('  First child:', timelineContainer.children[0]?.tagName);
  
  // Проверяем что элементы действительно в DOM
  const auctionCircleNow = document.getElementById('modal-progress-auction-circle');
  const transitCircleNow = document.getElementById('modal-progress-transit-circle');
  console.log('  Auction circle class:', auctionCircleNow?.className);
  console.log('  Transit circle class:', transitCircleNow?.className);
  
  // Сохраняем правильный HTML для проверки
  const correctHTML = timelineContainer.innerHTML;
  const correctLength = correctHTML.length;
  
  setTimeout(() => {
    console.log('⏰ Checking timeline after 50ms [' + callId + ']:');
    const containerNow = document.getElementById('modal-timeline-container');
    const currentLength = containerNow?.innerHTML.length;
    console.log('  Container HTML length now:', currentLength);
    if (currentLength !== correctLength) {
      console.error('❌❌❌ HTML WAS CHANGED! Original:', correctLength, 'Now:', currentLength);
      console.error('  Someone overwrote the timeline HTML!');
    }
  const transitCircle = document.getElementById('modal-progress-transit-circle');
  const auctionCircle = document.getElementById('modal-progress-auction-circle');
    console.log('  Auction circle class:', auctionCircle?.className);
    console.log('  Transit circle class:', transitCircle?.className);
    if (auctionCircle?.className.includes('bg-blue-500')) {
      console.warn('⚠️⚠️⚠️ AUCTION IS ACTIVE (should not be if status is InTransit)!');
    }
    if (transitCircle?.className.includes('bg-gray-300')) {
      console.warn('⚠️⚠️⚠️ TRANSIT IS GRAY (should be bg-blue-500 animate-pulse)!');
    }
  }, 50);

  // Also explicitly set the date values for the footer and modal (in case IDs appear in both places)
  const setDateForId = (id, val) => {
    try {
      const footerEl = document.getElementById(`footer-${id}`);
      const modalEl = document.getElementById(`modal-${id}`);
  const plainEl = document.getElementById(id);
      if (footerEl) footerEl.textContent = val || 'N/A';
      if (modalEl) modalEl.textContent = val || 'N/A';
  if (plainEl) plainEl.textContent = val || 'N/A';
      const innerEl = (timelineContainer && typeof timelineContainer.querySelector === 'function') ? timelineContainer.querySelector(`#modal-${id}`) : null;
      if (innerEl) innerEl.textContent = val || 'N/A';
    } catch (e) {
      console.warn('Could not set date for', id, e);
    }
  };

  // Display raw incoming stage values (no formatting) per request
  setDateForId('newDate', purchaseStageRaw || purchaseFallback || 'N/A');
  setDateForId('receivedDate', receivedStageRaw || receivedFallback || 'N/A');
  setDateForId('sailDate', loadedStageRaw || loadedFallback || 'N/A');
  // For inTransit - prefer stage raw, else show shipment departure/arrival raw string when in transit
  const inTransitRawDisplay = transitStageRaw || latestShipment.departureDate || latestShipment.arrivalDate || '';
  setDateForId('inTransitDate', inTransitRawDisplay || 'N/A');
  setDateForId('arriveDate', arriveStageRaw || arriveFallback || 'N/A');

  // Log the DOM values actually written (header/footer + modal area)
  try {
    const domVals = {
      newDate: document.getElementById('modal-newDate')?.textContent || null,
      receivedDate: document.getElementById('modal-receivedDate')?.textContent || null,
      sailDate: document.getElementById('modal-sailDate')?.textContent || null,
      inTransitDate: document.getElementById('modal-inTransitDate')?.textContent || null,
      arriveDate: document.getElementById('modal-arriveDate')?.textContent || null,
    };
    console.log('🧾 DOM timeline fields after update:', domVals);
    // optional visual debug highlight if enabled in console
    if (window.DEBUG_HIGHLIGHT) {
      ['newDate', 'receivedDate', 'sailDate', 'inTransitDate', 'arriveDate'].forEach(id => {
        const el = document.getElementById(`modal-${id}`) || document.getElementById(`footer-${id}`) || document.getElementById(id);
        if (el) {
          const prev = el.style.outline;
          el.style.outline = '3px solid rgba(255,0,0,0.6)';
          setTimeout(() => { el.style.outline = prev; }, 2500);
        }
      });
    }
    const showDuplicates = (id) => {
      const els = document.querySelectorAll(`#${id}`);
      console.log(`${id} DOM nodes count: ${els.length}`, Array.from(els).map(el => ({ tag: el.tagName, id: el.id, text: (el.textContent || '').slice(0, 40) })));
    };
    showDuplicates('newDate');
    showDuplicates('receivedDate');
    showDuplicates('sailDate');
    showDuplicates('inTransitDate');
    showDuplicates('arriveDate');
  } catch (e) {
    console.warn('Could not read DOM timeline fields after update', e);
  }

  // If modal timeline doesn't exist, make sure footer's circle/label/line classes reflect state
  if (modalTimelineMissing) {
    stages.forEach((stage, index) => {
      const stageIsCompleted = index < currentStage;
      const stageIsCurrent = index === currentStage;
      const circleClass = stageIsCompleted ? 'bg-green-500' : stageIsCurrent ? 'bg-blue-500 animate-pulse' : 'bg-gray-300';
      const iconClass = (stageIsCompleted || stageIsCurrent) ? 'text-white' : 'text-gray-500';
      const labelClass = stageIsCompleted ? 'text-green-700' : stageIsCurrent ? 'text-blue-600 font-bold' : 'text-gray-500';
      const lineClass = stageIsCompleted ? 'bg-green-500' : 'bg-gray-300';

      const circleEl = document.getElementById(`progress-${stage.id}-circle`);
      const labelEl = document.getElementById(`progress-${stage.id}-label`);
  const lineEl = document.getElementById(`modal-progress-line-${index + 1}`);

      const baseCircleBase = 'w-10 h-10 rounded-full flex items-center justify-center z-10 shadow-md';
      if (circleEl) circleEl.className = `${baseCircleBase} ${circleClass}`;
      if (labelEl) labelEl.className = `text-xs font-medium ${labelClass}`;
      if (lineEl) lineEl.className = `h-1 w-full ${lineClass}`;
    });
  }
  
  setTimeout(() => {
    console.log('⏰ Checking timeline after 200ms [' + callId + ']:');
    const containerNow = document.getElementById('modal-timeline-container');
    const currentLength = containerNow?.innerHTML.length;
    console.log('  Container HTML length now:', currentLength);
    if (currentLength !== correctLength) {
      console.error('❌❌❌ HTML WAS CHANGED! Original:', correctLength, 'Now:', currentLength);
    }
  const transitCircle = document.getElementById('modal-progress-transit-circle');
  const auctionCircle = document.getElementById('modal-progress-auction-circle');
    console.log('  Auction circle class:', auctionCircle?.className);
    console.log('  Transit circle class:', transitCircle?.className);
  }, 200);
  
  console.log('\n✅ renderShipmentTimeline COMPLETED [' + callId + ']');
  console.log('╚═══════════════════════════════════════════════════════╝\n');
}

// Устанавливаем наблюдатель за изменениями timeline контейнера
if (typeof window.timelineObserverInstalled === 'undefined') {
  window.timelineObserverInstalled = true;
  console.log('🔭 Installing MutationObserver for modal-timeline-container');
  
  // Устанавливаем СРАЗУ, не ждем 100ms
  const installObserver = () => {
    const container = document.getElementById('modal-timeline-container');
    if (container) {
  const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' || mutation.type === 'characterData') {
            console.log('🚨🚨🚨 TIMELINE CONTAINER MODIFIED! 🚨🚨🚨');
            console.log('  Mutation type:', mutation.type);
            console.log('  New HTML length:', container.innerHTML.length);
            console.log('  New HTML preview:', container.innerHTML.substring(0, 200));
            console.log('  Modified by:');
            console.trace();
          }

          // Debounced re-render to ensure the modal timeline preserves raw stage values
          try {
            if (!window._timelineObserverRerenderLock) {
              window._timelineObserverRerenderLock = true;
              setTimeout(() => {
                try {
                  if (typeof window.renderShipmentTimeline === 'function') {
                    window.renderShipmentTimeline(window.latestOrderStatus?.current_status || '');
                    console.log('🔁 Re-run renderShipmentTimeline after DOM mutation');
                  }
                } catch (reErr) {
                  console.warn('Error re-running renderShipmentTimeline via observer:', reErr);
                } finally {
                  window._timelineObserverRerenderLock = false;
                }
              }, 50);
            }
          } catch (err) {
            console.error('Error in timeline mutation handler', err);
          }
        });
      });
      
      observer.observe(container, {
        childList: true,
        subtree: true,
        characterData: true,
        characterDataOldValue: true
      });
      
      console.log('✅ MutationObserver installed on modal-timeline-container');
    } else {
      // Если контейнер еще не существует, попробуем позже
      setTimeout(installObserver, 50);
    }
  };

  // Additionally watch the modal-data-container to re-render timeline if any other code overwrites it
  if (typeof window.modalDataObserverInstalled === 'undefined') {
    window.modalDataObserverInstalled = true;
    const installModalObserver = () => {
      const modalDataContainer = document.getElementById('modal-data-container');
      if (!modalDataContainer) {
        setTimeout(installModalObserver, 50);
        return;
      }
      const mObserver = new MutationObserver((mutations) => {
        let mutated = false;
        mutations.forEach(m => { if (m.type === 'childList' || m.type === 'characterData' || m.type === 'attributes') { mutated = true; }});
        if (!mutated) return;
        try {
          if (!window._timelineObserverRerenderLock) {
            window._timelineObserverRerenderLock = true;
            setTimeout(() => {
              try {
                if (typeof window.renderShipmentTimeline === 'function') {
                  window.renderShipmentTimeline(window.latestOrderStatus?.current_status || '');
                }
              } catch (err) {
                console.warn('Error re-invoking renderShipmentTimeline from modal-data observer', err);
              } finally {
                window._timelineObserverRerenderLock = false;
              }
            }, 50);
          }
        } catch (err) { console.warn('modal-data observer problem', err); }
      });
      mObserver.observe(modalDataContainer, { childList: true, subtree: true, attributes: true, characterData: true });
      console.log('✅ Modal data MutationObserver installed on modal-data-container');
    };
    installModalObserver();
  }
  
  installObserver();
}

function updateContainerRouteInfo(containerData) {
  console.log("📦 updateContainerRouteInfo called with:", containerData);

  const routeContent = document.getElementById("container-route-content");
  if (!routeContent) {
    console.error("❌ container-route-content element not found!");
    return;
  }
  if (!containerData || !containerData.route) {
    console.error("❌ No container data or route!", {
      hasContainerData: !!containerData,
      hasRoute: containerData ? !!containerData.route : false,
      containerData: containerData,
    });
    return;
  }

  console.log("✅ Found", containerData.route.length, "ports in route");
  console.log(
    "📍 Route details:",
    JSON.stringify(containerData.route, null, 2)
  );

  let html = "";
  containerData.route.forEach((port, index) => {
    console.log(`🏙️ Processing port ${index}:`, {
      city: port.city,
      city_raw: port.city_raw,
      steps: port.steps,
      stepsCount: port.steps ? port.steps.length : 0,
    });

    const isFirst = index === 0;
    const isLast = index === containerData.route.length - 1;

    html += `
            <div class="mb-4 last:mb-0">
                <div class="flex items-center space-x-2 mb-2">
                    <i class="fas fa-map-marker-alt ${isFirst
        ? "text-red-500"
        : isLast
          ? "text-green-500"
          : "text-blue-600"
      }"></i>
                    <h4 class="font-semibold ${isFirst
        ? "text-red-800"
        : isLast
          ? "text-green-800"
          : "text-blue-800"
      }">${port.city || port.city_raw || "Unknown"}</h4>
                </div>
                <ol class="border-l border-gray-300 ml-2 pl-4 space-y-2">
        `;

    (port.steps || []).forEach((step) => {
      const stepDate = step.action_date ? new Date(step.action_date) : null;
      const now = new Date();
      const isCompleted = stepDate && stepDate <= now;
      const statusClass = isCompleted ? "bg-green-500" : "bg-gray-300";

      html += `
                <li class="relative pb-2">
                    <span class="absolute w-3 h-3 ${statusClass} rounded-full mt-1.5 -left-1.5 border border-white"></span>
                    <div class="ml-4">
                        <p class="text-gray-600">
                            <span class="font-medium">${step.action_type || "Unknown step"
        }</span> 
                            on ${step.action_date
          ? formatDateTime(step.action_date)
          : "N/A"
        }
                        </p>
                    </div>
                </li>
            `;
    });

    // Если нет шагов, показываем базовую информацию
    if (!port.steps || port.steps.length === 0) {
      html += `
                <li class="relative pb-2">
                    <span class="absolute w-3 h-3 bg-gray-300 rounded-full mt-1.5 -left-1.5 border border-white"></span>
                    <div class="ml-4">
                        <p class="text-gray-600">No tracking data available</p>
                    </div>
                </li>
            `;
    }

    html += `</ol></div>`;
  });

  console.log("✅ Generated HTML length:", html.length);
  console.log("📄 HTML preview:", html.substring(0, 500));
  routeContent.innerHTML = html;
  console.log("✅ Route info updated successfully");
}

async function fetchExternalCarrier(container, companyParam) {
  try {
    const company = (companyParam || "oocl").trim();
    const url = `/api/container-tracking?container=${encodeURIComponent(
      container
    )}&company=${encodeURIComponent(company)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return;
    const data = await res.json();
    const extCompany = data && data.company ? data.company : "";
    if (extCompany) {
      window.latestContainerData = Object.assign(
        {},
        window.latestContainerData || {},
        { company: extCompany }
      );
      document.querySelectorAll("#shipmentDetails .info-row").forEach((row) => {
        const strong = row.querySelector("strong");
        const span = row.querySelector("span");
        if (
          strong &&
          span &&
          (strong.textContent.trim() === "Carrier:" ||
            strong.textContent.trim() === "Shipping Line:")
        ) {
          span.textContent = extCompany;
        }
      });
      const companyNameEl = document.getElementById("companyName");
      if (companyNameEl) companyNameEl.textContent = extCompany;
    }
  } catch (_) { }
}

function openVinContainerModal() {
  // Ищем модальное окно внутри modalContainer
  const modalContainer = document.getElementById("modalContainer");
  if (modalContainer) {
    const modal = modalContainer.querySelector("#vinContainerModal");
    if (modal) {
      modal.style.display = "flex";
      if (window.ModalManager && typeof window.ModalManager.open === 'function') {
        window.ModalManager.open();
        if (typeof window.ModalManager.updateModalOverlayAlignment === 'function') {
          window.ModalManager.updateModalOverlayAlignment();
        }
      } else {
        document.body.style.overflow = "hidden";
      }
    } else {
      console.error("vinContainerModal not found inside modalContainer");
      // Fallback: показываем весь modalContainer
      modalContainer.style.display = "block";
      if (window.ModalManager && typeof window.ModalManager.open === 'function') {
        window.ModalManager.open();
        if (typeof window.ModalManager.updateModalOverlayAlignment === 'function') {
          window.ModalManager.updateModalOverlayAlignment();
        }
      } else {
        document.body.style.overflow = "hidden";
      }
    }
  } else {
    console.error("modalContainer not found");
  }
}

function closeVinContainerModal() {
  const modalContainer = document.getElementById("modalContainer");
  if (modalContainer) {
    const modal = modalContainer.querySelector("#vinContainerModal");
    if (modal) {
      modal.style.display = "none";
    }
    modalContainer.style.display = "none";
  }
  if (window.ModalManager && typeof window.ModalManager.close === 'function') {
    window.ModalManager.close();
  } else {
    document.body.style.overflow = "auto";
  }

  // Очистка маркера корабля
  if (window.shipMarker) {
    window.shipMarker.remove();
    window.shipMarker = null;
  }

  // Очистка других элементов
  const vehicleInfo = document.getElementById("vehicleInfo");
  if (vehicleInfo) {
    vehicleInfo.style.display = "none";
  }

  setTimeout(() => {
    window.location.reload();
  }, 0);
}

function showLoading() { }
function hideLoading() { }

// ❌ ДУБЛИКАТЫ УДАЛЕНЫ: showError, hideError (неправильные ID элементов)
// ✅ Используются версии выше (строка ~747, ~751) с правильными ID: modal-error, modal-error-message

window.addEventListener("click", function (event) {
  const modal = document.getElementById("vinContainerModal");
  if (event.target === modal) {
    closeVinContainerModal();
  }
});

// Order data loading function
async function loadOrderData(vin) {
  console.log("loadOrderData called with VIN:", vin);

  if (!vin || vin === "N/A") {
    console.log("No VIN provided for order data");
    return;
  }

  try {
    console.log("📞 Fetching order data for VIN:", vin);
    const response = await fetch(`/api/orders/vin/${vin}`);

    console.log("📡 API /api/orders/vin response:", {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      url: response.url
    });

    if (!response.ok) {
      console.warn(`⚠️ API /api/orders/vin/${vin} failed:`, {
        status: response.status,
        isClientError: response.status >= 400 && response.status < 500,
        isServerError: response.status >= 500,
        message: response.status === 500 ? 'INTERNAL SERVER ERROR - backend problem!' : response.statusText
      });
      
      // Просто проверяем Auction Details без показа сообщения об ошибке
      setTimeout(() => {
        console.log('🔄 Checking Auction Details after API error...');
        checkAndHideAuctionDetails();
      }, 300);
      return;
    }

    const result = await response.json();
    console.log("✅ Order data response:", result);

    if (result.success && result.data) {
      const orderData = result.data;

      // Store order data globally for delivery branch lookup
      window.latestOrderData = orderData;

      // Update buyer number
      const buyerNumberEl = document.getElementById("modal-buyer-number");
      if (buyerNumberEl) {
        buyerNumberEl.textContent = orderData.buyer_number || "N/A";
      }

      // Update order number
      const orderNumberEl = document.getElementById("modal-order-number");
      if (orderNumberEl) {
        orderNumberEl.textContent = orderData.order_number || "N/A";
      }

      // Update load number
      const loadNumberEl = document.getElementById("modal-load-number");
      if (loadNumberEl) {
        loadNumberEl.textContent = orderData.load_number || "N/A";
      }

      // Update pickup location
      const pickupLocationEl = document.getElementById("modal-pickup-location");
      if (pickupLocationEl) {
        pickupLocationEl.textContent = orderData.pickup_location || "N/A";
      }

      // Update purchase date (from auction data if available)
      const purchaseDateEl = document.getElementById("modal-purchase-date");
      if (purchaseDateEl) {
        // Попытка получить дату из разных источников
        const purchaseDate = orderData.purchase_date || 
                           vehicleData?.auction?.purchaseDate || 
                           vehicleData?.data?.auction?.purchaseDate;
        purchaseDateEl.textContent = purchaseDate ? formatDateTime(purchaseDate) : "N/A";
      }

      // Update delivery location - THIS IS THE KEY FIELD!
      const deliveryLocationEl = document.getElementById(
        "modal-delivery-location"
      );
      if (deliveryLocationEl) {
        deliveryLocationEl.textContent = orderData.delivery_location || "N/A";
      }

      // Also update the Delivery Branch field with order data!
      const modalDeliveryBranch = document.getElementById("modal-delivery");
      if (modalDeliveryBranch && orderData.delivery_location) {
        const currentValue = (modalDeliveryBranch.textContent || "").trim();
        // Обновляем если текущее значение пустое, "N/A", "..." или "-"
        if (!currentValue || currentValue === "N/A" || currentValue === "..." || currentValue === "-") {
          console.log("🏢 Updating Delivery Branch from order data:", orderData.delivery_location);
          modalDeliveryBranch.textContent = orderData.delivery_location;
          modalDeliveryBranch.style.color = ""; // reset color
        }
      }

      // Update order status (format without underscores)
      const orderStatusEl = document.getElementById("modal-order-status");
      if (orderStatusEl) {
        const status = orderData.status || "N/A";
        // Replace underscores with spaces and capitalize first letter of each word
        const formattedStatus = status === "N/A" ? status :
          status.split('_').map(word =>
            word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          ).join(' ');
        orderStatusEl.textContent = formattedStatus;
      }

      // Update created at
      const createdAtEl = document.getElementById("modal-created-at");
      if (createdAtEl) {
        createdAtEl.textContent = orderData.created_at
          ? formatDateTime(orderData.created_at)
          : "N/A";
      }

      console.log("✅ Order data loaded successfully");
      
      // 🎨 Проверяем Auction Details ПОСЛЕ загрузки order data
      // Увеличенная задержка для гарантии, что DOM обновился (особенно для медленного интернета)
      setTimeout(() => {
        console.log('🔄 Final auction details check (after order data)...');
        checkAndHideAuctionDetails();
      }, 500); // Увеличено с 300ms до 500ms
    }
  } catch (error) {
    console.error("Error loading order data:", error);
    // 🎨 Проверяем даже при ошибке
    setTimeout(() => {
      console.log('🔄 Checking Auction Details (error case)...');
      checkAndHideAuctionDetails();
    }, 300); // Увеличено с 200ms до 300ms
  }
}

// Function to hide ship tracking section when container data is not available
function showContainerNotAvailableMessage() {
  const shipTrackingSection = document.getElementById("ship-tracking-section");
  
  if (shipTrackingSection) {
    shipTrackingSection.style.display = "none";
    console.log("📍 Hidden ship tracking section - container not available");
  } else {
    console.warn("⚠️ ship-tracking-section element not found");
  }
}

// Container tracking functions
async function loadContainerTracking(containerNumber) {
  console.log("loadContainerTracking called with:", containerNumber);

  if (!containerNumber || containerNumber === "N/A") {
    console.warn("❌ Container number not available, cannot load map");
    
    // Hide the ship tracking section since no container data available
    showContainerNotAvailableMessage();
    return;
  }

  try {
    // Ждём реальные данные, не показываем пустой скелет
  } catch (_) { }

  try {
    console.log("Fetching data for container:", containerNumber);

    const apiUrl = `/api/container-tracking?container=${containerNumber}&company=maersk`;
    console.log("Local API URL:", apiUrl);

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    console.log("API response status:", response.status);
    console.log("API response headers:", response.headers);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const containerData = await response.json();
    window.latestContainerData = containerData;
    console.log("Container data loaded:", containerData);
    console.log("Container data structure check:", {
      hasCompany: !!containerData.company,
      hasContainerNumber: !!containerData.container_number,
      hasRoute: !!containerData.route,
      routeLength: containerData.route ? containerData.route.length : 0,
      routeIsArray: Array.isArray(containerData.route),
    });

    // Update carrier and container info in sidebar
    const modalCarrierEx = document.getElementById("modal-carrier-ex");
    const modalContainerEx = document.getElementById("modal-container-ex");
    if (modalCarrierEx) {
      modalCarrierEx.textContent = containerData.company || "N/A";
      console.log("✅ Updated modal-carrier-ex:", modalCarrierEx.textContent);
    }
    if (modalContainerEx) {
      modalContainerEx.textContent =
        containerData.container_number || containerNumber;
      console.log(
        "✅ Updated modal-container-ex:",
        modalContainerEx.textContent
      );
    }

    // Update route information in sidebar
    console.log("🚀 Calling updateContainerRouteInfo...");
    updateContainerRouteInfo(containerData);

    if (typeof L === "undefined") {
      console.error("Leaflet is not loaded!");
      showError(
        "Map library not loaded. Please refresh the page and try again."
      );
      return;
    }

    // Show ship tracking section since we have valid container data
    const shipTrackingSection = document.getElementById("ship-tracking-section");
    if (shipTrackingSection) {
      shipTrackingSection.style.display = "block";
      console.log("✅ Showing ship tracking section - container data available");
    }

    initContainerMapWithData(containerData);
    timeMode = "local";
  } catch (error) {
    console.error("Error loading container data:", error);
    try {
      const shipment = window.latestShipment || {};
      console.log("📦 Building fallback route from shipment data:", shipment);

      // Build route from shipment data
      const route = [];

      // Origin port with coordinates
      if (shipment.originPort) {
        const originCoords = getPortCoordinates(shipment.originPort);
        
        const originStep = {
          city: shipment.originPort,
          city_raw: shipment.originPort,
          steps: [],
          lat: originCoords?.lat || null,
          lng: originCoords?.lng || null,
        };

        if (shipment.departureDate) {
          originStep.steps.push({
            action_type: "Gate out Empty",
            action_date: shipment.departureDate,
          });
          originStep.steps.push({
            action_type: "Load",
            action_date: shipment.departureDate,
          });
          originStep.steps.push({
            action_type: "Vessel departure",
            action_date: shipment.departureDate,
          });
        }

        route.push(originStep);
        console.log(`📍 Origin port: ${shipment.originPort}`, originCoords);
      }

      // Destination port with coordinates
      if (
        shipment.destinationPort &&
        shipment.destinationPort !== shipment.originPort
      ) {
        const destCoords = getPortCoordinates(shipment.destinationPort);
        
        const destStep = {
          city: shipment.destinationPort,
          city_raw: shipment.destinationPort,
          steps: [],
          lat: destCoords?.lat || null,
          lng: destCoords?.lng || null,
        };

        if (shipment.arrivalDate) {
          destStep.steps.push({
            action_type: "Vessel arrival",
            action_date: shipment.arrivalDate,
          });
        }

        route.push(destStep);
        console.log(`📍 Destination port: ${shipment.destinationPort}`, destCoords);
      }

      console.log("📦 Fallback route created:", route);

      const fallbackData = {
        company: shipment.carrierOut || "Maersk",
        container_number: shipment.container || "",
        arrival_date: shipment.arrivalDate || "",
        route: route,
      };

      console.log("📦 Fallback data:", fallbackData);
      updateContainerRouteInfo(fallbackData);
      
      // Show ship tracking section for fallback data too
      const shipTrackingSection = document.getElementById("ship-tracking-section");
      if (shipTrackingSection) {
        shipTrackingSection.style.display = "block";
        console.log("✅ Showing ship tracking section - fallback data available");
      }
      
      initContainerMapWithData(fallbackData);
      // ❌ setTimeModeNY() removed - function doesn't exist
    } catch (err) {
      console.error("Error in fallback:", err);
    }
    const errorDiv = document.getElementById("errorMessage");
    if (errorDiv) errorDiv.textContent = "";
  }
}

function closeContainerTracking() {
  const containerSection = document.getElementById("containerTrackingSection");
  containerSection.style.display = "none";

  if (containerMap) {
    containerMap.remove();
    containerMap = null;
  }

  const trackingPanel = document.getElementById("trackingPanel");
  if (trackingPanel) {
    trackingPanel.style.display = "none";
  }

  const mapContainer = document.getElementById("containerMap");
  if (mapContainer) {
    mapContainer.innerHTML = `
            <div style="
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                text-align: center;
                color: #94a3b8;
            ">
                <div style="font-size: 48px; margin-bottom: 10px;">🗺️</div>
                <div></div>
            </div>
        `;
  }
}

function updateShipPositionInfo(
  progress,
  departureDate,
  arrivalDate,
  routePath
) {
  const progressElement = document.getElementById("ship-progress");
  const etaElement = document.getElementById("ship-eta");
  const distanceElement = document.getElementById("ship-distance");
  const statusElement = document.getElementById("ship-status");

  if (progressElement) {
    progressElement.textContent = `${(progress * 100).toFixed(1)}%`;
  }

  if (etaElement && arrivalDate) {
    const now = new Date();
    const arrival = new Date(arrivalDate);
    const remainingTime = arrival - now;

    if (remainingTime <= 0) {
      etaElement.textContent = "Arrived";
      if (statusElement) {
        statusElement.textContent = "Arrived";
        statusElement.className = "font-medium text-green-600";
      }
    } else {
      const days = Math.floor(remainingTime / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (remainingTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      etaElement.textContent = `${days}d ${hours}h`;
      if (statusElement) {
        statusElement.textContent = "In Transit";
        statusElement.className = "font-medium text-blue-600";
      }
    }
  }

  if (distanceElement && routePath) {
    const totalDistance = calculateDistance(routePath);
    const remainingDistance = totalDistance * (1 - progress);
    distanceElement.textContent = `${remainingDistance.toFixed(0)} km`;
  }
}

function calculateDistance(path) {
  let totalDistance = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const lat1 = path[i][0];
    const lon1 = path[i][1];
    const lat2 = path[i + 1][0];
    const lon2 = path[i + 1][1];

    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    totalDistance += R * c;
  }
  return totalDistance;
}

// Функция для расчета текущей позиции корабля на основе времени
function calculateShipPosition(
  departureDate,
  arrivalDate,
  routePath,
  currentProgress = null
) {
  if (!routePath || routePath.length < 2) {
    return routePath && routePath[0] ? routePath[0] : { lat: 0, lng: 0 };
  }

  const progress =
    currentProgress !== null
      ? currentProgress
      : calculateProgressBasedOnTime(departureDate, arrivalDate);

  return interpolateAlongPolyline(routePath, progress);
}

function calculateShipProgress(departureDate, arrivalDate) {
  const now = new Date();
  let departure = new Date(departureDate);
  let arrival = new Date(arrivalDate);

  console.log("🚢 calculateShipProgress DEBUG:", {
    now: now.toISOString(),
    departure: departure.toISOString(),
    arrival: arrival.toISOString(),
    departureDate_raw: departureDate,
    arrivalDate_raw: arrivalDate,
  });

  // ⚠️ ИСПРАВЛЕНИЕ: если даты перепутаны (arrival раньше departure), МЕНЯЕМ ИХ МЕСТАМИ
  if (arrival < departure) {
    console.warn("⚠️ DATES SWAPPED: Arrival date was before departure date!");
    console.warn(`   Original: departure=${departure.toISOString()}, arrival=${arrival.toISOString()}`);
    [departure, arrival] = [arrival, departure]; // Swap dates
    console.warn(`   Corrected: departure=${departure.toISOString()}, arrival=${arrival.toISOString()}`);
  }

  const totalJourneyTime = arrival - departure;
  const elapsedTime = Math.max(0, now - departure);
  const progress = totalJourneyTime > 0 ? elapsedTime / totalJourneyTime : 0;

  console.log("📊 Progress calculation:", {
    totalJourneyTime_ms: totalJourneyTime,
    totalJourneyTime_days: (totalJourneyTime / (1000 * 60 * 60 * 24)).toFixed(2),
    elapsedTime_ms: elapsedTime,
    elapsedTime_days: (elapsedTime / (1000 * 60 * 60 * 24)).toFixed(2),
    progress_raw: progress,
    progress_clamped: Math.max(0, Math.min(1, progress)),
    progress_percent: (progress * 100).toFixed(2) + "%",
  });

  // Если даты все еще некорректные после свопа
  if (totalJourneyTime <= 0) {
    console.error("❌ INVALID DATES: Total journey time is 0 or negative!");
    return 0; // Показываем в начальной точке
  }

  // ⚠️ ПРОВЕРКА: если корабль еще не выехал
  if (elapsedTime < 0) {
    console.warn("⏳ Ship hasn't departed yet (departure in future)");
    return 0;
  }

  // ⚠️ ПРОВЕРКА: если корабль уже прибыл (или это старые данные)
  if (progress > 1) {
    const daysOverdue = ((now - arrival) / (1000 * 60 * 60 * 24)).toFixed(1);
    console.warn(`🏁 Ship has already arrived ${daysOverdue} days ago (progress > 100%)`);
    console.warn("   Setting position to 100% (destination port)");
    return 1;
  }

  // ⚠️ ПРОВЕРКА: если journey в прошлом (старые данные)
  if (now > arrival) {
    const daysAgo = ((now - arrival) / (1000 * 60 * 60 * 24)).toFixed(1);
    console.warn(`📦 Historical shipment - arrived ${daysAgo} days ago`);
    console.warn("   Setting position to 100% (destination port)");
    return 1;
  }

  return Math.max(0, Math.min(1, progress));
}

function calculateCurrentShipPosition(routePath, progress) {
  console.log("🧮 calculateCurrentShipPosition called with:", {
    routePathLength: routePath?.length,
    progress: progress,
    firstPoint: routePath?.[0],
    lastPoint: routePath?.[routePath.length - 1],
  });

  if (!routePath || routePath.length < 2) {
    console.warn("❌ Invalid routePath");
    return routePath && routePath[0]
      ? { lat: routePath[0][0], lng: routePath[0][1] }
      : { lat: 0, lng: 0 };
  }

  let totalLength = 0;
  let segmentLengths = [];

  // Calculate segment lengths
  for (let i = 0; i < routePath.length - 1; i++) {
    const lat1 = routePath[i][0];
    const lon1 = routePath[i][1];
    const lat2 = routePath[i + 1][0];
    const lon2 = routePath[i + 1][1];

    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const segmentDistance = R * c;

    segmentLengths.push(segmentDistance);
    totalLength += segmentDistance;
  }

  console.log("📏 Route analysis:", {
    totalLength: totalLength.toFixed(2) + " km",
    segments: segmentLengths.length,
    targetDistance: (totalLength * progress).toFixed(2) + " km",
  });

  const targetDistance = totalLength * progress;

  // Find current segment
  let accumulatedDistance = 0;
  let currentSegmentIndex = 0;

  for (let i = 0; i < segmentLengths.length; i++) {
    if (accumulatedDistance + segmentLengths[i] > targetDistance) {
      currentSegmentIndex = i;
      break;
    }
    accumulatedDistance += segmentLengths[i];
  }

  console.log("📌 Current segment:", {
    index: currentSegmentIndex,
    accumulatedDistance: accumulatedDistance.toFixed(2) + " km",
    segmentLength: segmentLengths[currentSegmentIndex]?.toFixed(2) + " km",
  });

  const segmentStartPoint = routePath[currentSegmentIndex];
  const segmentEndPoint = routePath[currentSegmentIndex + 1];

  if (!segmentStartPoint || !segmentEndPoint) {
    console.error("❌ Invalid segment points");
    return { lat: routePath[0][0], lng: routePath[0][1] };
  }

  const segmentLength = segmentLengths[currentSegmentIndex];

  const distanceInSegment = targetDistance - accumulatedDistance;
  const segmentProgress = distanceInSegment / segmentLength;

  console.log("🎯 Segment progress:", {
    distanceInSegment: distanceInSegment.toFixed(2) + " km",
    segmentProgress: (segmentProgress * 100).toFixed(1) + "%",
  });

  const currentLat =
    segmentStartPoint[0] +
    (segmentEndPoint[0] - segmentStartPoint[0]) * segmentProgress;
  const currentLng =
    segmentStartPoint[1] +
    (segmentEndPoint[1] - segmentStartPoint[1]) * segmentProgress;

  const result = {
    lat: currentLat,
    lng: currentLng,
    progress: progress,
    segmentProgress: segmentProgress,
  };

  console.log("✅ Final position:", result);
  return result;
}

function animateShipFromCurrentPosition(
  shipMarker,
  routePath,
  remainingTimeMs
) {
  if (!routePath || routePath.length < 2) {
    console.warn("Invalid routePath for animation:", routePath);
    return;
  }

  // Validate all points in routePath
  const validRoutePath = routePath.filter(
    (point) =>
      Array.isArray(point) &&
      point.length >= 2 &&
      isFinite(point[0]) &&
      isFinite(point[1])
  );

  if (validRoutePath.length < 2) {
    console.warn("Not enough valid points in routePath after filtering");
    return;
  }

  let currentIndex = 0;
  const totalAnimationTime = remainingTimeMs;
  const startTime = performance.now();

  function move() {
    if (currentIndex >= validRoutePath.length - 1) return;

    const start = validRoutePath[currentIndex];
    const end = validRoutePath[currentIndex + 1];

    // Validate start and end points
    if (
      !Array.isArray(start) ||
      !Array.isArray(end) ||
      start.length < 2 ||
      end.length < 2 ||
      !isFinite(start[0]) ||
      !isFinite(start[1]) ||
      !isFinite(end[0]) ||
      !isFinite(end[1])
    ) {
      console.warn("Invalid route points at index", currentIndex, {
        start,
        end,
      });
      currentIndex++;
      move(); // Skip to next segment
      return;
    }

    const lat1 = start[0];
    const lon1 = start[1];
    const lat2 = end[0];
    const lon2 = end[1];

    // Calculate segment distance
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const segmentDistance = R * c;

    // Calculate total remaining distance
    let totalRemainingDistance = 0;
    for (let i = currentIndex; i < validRoutePath.length - 1; i++) {
      const p1 = validRoutePath[i];
      const p2 = validRoutePath[i + 1];
      const R = 6371;
      const dLat = ((p2[0] - p1[0]) * Math.PI) / 180;
      const dLon = ((p2[1] - p1[1]) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((p1[0] * Math.PI) / 180) *
        Math.cos((p2[0] * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      totalRemainingDistance += R * c;
    }

    const segmentTime =
      (segmentDistance / totalRemainingDistance) * totalAnimationTime;

    // Rotate ship icon
    const iconElement = shipMarker.getElement ? shipMarker.getElement() : null;
    if (iconElement && iconElement.querySelector) {
      const svgElement = iconElement.querySelector("svg");
      if (svgElement) {
        const angle =
          (Math.atan2(end[0] - start[0], end[1] - start[1]) * 180) / Math.PI +
          90;
        svgElement.style.transform = `rotate(${angle}deg)`;
      }
    }

    const segmentStartTime = performance.now();

    function animateSegment(currentTime) {
      const elapsedSegmentTime = currentTime - segmentStartTime;
      const progress = Math.min(elapsedSegmentTime / segmentTime, 1);

      const lat = start[0] + (end[0] - start[0]) * progress;
      const lng = start[1] + (end[1] - start[1]) * progress;

      // Validate calculated position before setting
      if (!isFinite(lat) || !isFinite(lng)) {
        console.warn("Invalid calculated position:", {
          lat,
          lng,
          start,
          end,
          progress,
        });
        currentIndex++;
        move(); // Skip to next segment
        return;
      }

      if (shipMarker && shipMarker.setLatLng) {
        shipMarker.setLatLng([lat, lng]);
      }

      if (progress < 1) {
        requestAnimationFrame(animateSegment);
      } else {
        currentIndex++;
        move();
      }
    }

    if (shipMarker && shipMarker.setLatLng) {
      requestAnimationFrame(animateSegment);
    }
  }

  if (shipMarker && shipMarker.setLatLng) {
    move();
  }
}

// =============================================================================
// ⚠️ ДУБЛИКАТЫ ФУНКЦИЙ УДАЛЕНЫ - используются версии с логированием выше
// calculateShipProgress, calculateCurrentShipPosition, updateShipPositionInfo
// находятся выше в коде (около строки 2442)
// =============================================================================

// =============================================================================
// ГЛАВНАЯ ФУНКЦИЯ: Инициализация карты контейнера с данными
// =============================================================================
async function initContainerMapWithData(containerData) {
  console.log("========================================");
  console.log("📦📦📦 initContainerMapWithData CALLED");
  console.log("📦 Stack trace:", new Error().stack);
  console.log("📦 Container data:", containerData);
  console.log("========================================");

  if (
    !containerData ||
    !containerData.route ||
    !Array.isArray(containerData.route)
  ) {
    console.warn("Invalid container data or route");
    return;
  }

  // 1. ИНИЦИАЛИЗАЦИЯ КАРТЫ через менеджер
  const map = ContainerMapManager.initMap("containerMap");
  if (!map) {
    console.error("Failed to initialize map");
    return;
  }

  // 2. ПОДГОТОВКА ДАННЫХ ПОРТОВ
  const routeArray = containerData.route;
  const cleanedRoute = routeArray
    .filter((p) => p && p.city)
    .map((p) => {
      let lat = p.lat || null;
      let lng = p.lng || null;
      
      // Если координаты отсутствуют, попробуем получить их из базы данных
      if ((lat === null || lng === null) && p.city) {
        const coords = getPortCoordinates(p.city);
        if (coords) {
          lat = coords.lat;
          lng = coords.lng;
          console.log(`📍 Found coordinates for ${p.city}:`, coords);
        }
      }
      
      return {
        city: normalizeCityName(p.city),
        city_raw: p.city,
        steps: Array.isArray(p.steps) ? p.steps : [],
        lat: lat,
        lng: lng,
      };
    });

  console.log("🔍 Cleaned route (before filtering):", cleanedRoute);
  
  const portsWithCoords = cleanedRoute.filter(
    (p) =>
      p &&
      p.lat !== null &&
      p.lng !== null &&
      isFinite(p.lat) &&
      isFinite(p.lng)
  );

  console.log("🔍 Ports filtering results:", {
    totalPorts: cleanedRoute.length,
    portsWithCoords: portsWithCoords.length,
    cleanedRoute: cleanedRoute.map(p => ({
      city: p.city,
      hasLat: p.lat !== null && p.lat !== undefined,
      hasLng: p.lng !== null && p.lng !== undefined,
      latValue: p.lat,
      lngValue: p.lng,
      isLatFinite: isFinite(p.lat),
      isLngFinite: isFinite(p.lng)
    }))
  });

  if (portsWithCoords.length < 2) {
    console.error("❌ Not enough ports with valid coordinates!");
    console.error("📍 Need at least 2 ports, but got:", portsWithCoords.length);
    console.error("📍 All ports data:", cleanedRoute);
    return;
  }

  console.log("✅ Ports with valid coordinates:", portsWithCoords);

  // 3. ПОЛУЧЕНИЕ ДЕТАЛЬНОГО МАРШРУТА ЧЕРЕЗ API (waypoints)
  let detailedRouteCoordinates = [];

  try {
    console.log("🌊 Fetching detailed sea routes...");

    // Запрашиваем детальный маршрут для каждого сегмента
    for (let i = 0; i < portsWithCoords.length - 1; i++) {
      const fromPort = portsWithCoords[i];
      const toPort = portsWithCoords[i + 1];

      const url = `/api/sea-route?from_port=${encodeURIComponent(
        fromPort.city_raw
      )}&to_port=${encodeURIComponent(toPort.city_raw)}`;
      console.log(
        `  Fetching segment ${i + 1}: ${fromPort.city} → ${toPort.city}`
      );

      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
        });

        if (response.ok) {
          const seaRouteData = await response.json();

          if (seaRouteData.success && seaRouteData.data?.routes?.length > 0) {
            const route = seaRouteData.data.routes[0];
            const waypoints = route.waypoints || [];

            console.log(
              `  ✅ Got ${waypoints.length} waypoints for ${fromPort.city} → ${toPort.city}`
            );

            // Добавляем waypoints к маршруту
            for (const wp of waypoints) {
              const lat =
                typeof wp.lat === "string" ? parseFloat(wp.lat) : wp.lat;
              const lng =
                typeof wp.lng === "string" ? parseFloat(wp.lng) : wp.lng;

              if (isFinite(lat) && isFinite(lng)) {
                detailedRouteCoordinates.push([lat, lng]);
              }
            }
          } else {
            console.warn(`  ⚠️ No waypoints, using direct line`);
            // Fallback: прямая линия между портами
            if (i === 0) {
              detailedRouteCoordinates.push([fromPort.lat, fromPort.lng]);
            }
            detailedRouteCoordinates.push([toPort.lat, toPort.lng]);
          }
        } else {
          console.warn(`  ⚠️ API failed, using direct line`);
          if (i === 0) {
            detailedRouteCoordinates.push([fromPort.lat, fromPort.lng]);
          }
          detailedRouteCoordinates.push([toPort.lat, toPort.lng]);
        }
      } catch (error) {
        console.error(`  ❌ Error fetching segment:`, error);
        // Fallback: прямая линия
        if (i === 0) {
          detailedRouteCoordinates.push([fromPort.lat, fromPort.lng]);
        }
        detailedRouteCoordinates.push([toPort.lat, toPort.lng]);
      }
    }
  } catch (error) {
    console.error("❌ Error building detailed route:", error);
    // Полный fallback: используем только порты
    detailedRouteCoordinates = portsWithCoords.map((p) => [p.lat, p.lng]);
  }

  // Проверяем что получили валидные координаты
  detailedRouteCoordinates = detailedRouteCoordinates.filter(
    (coord) =>
      Array.isArray(coord) &&
      coord.length === 2 &&
      isFinite(coord[0]) &&
      isFinite(coord[1])
  );

  if (detailedRouteCoordinates.length < 2) {
    console.warn(
      "Not enough valid coordinates in detailed route, using ports only"
    );
    detailedRouteCoordinates = portsWithCoords.map((p) => [p.lat, p.lng]);
  }

  console.log(`🗺️ Final route has ${detailedRouteCoordinates.length} points`);

  // 4. ОТРИСОВКА ДЕТАЛЬНОГО МАРШРУТА через менеджер
  try {
    console.log("📍 Step 4: Drawing route...");
    ContainerMapManager.drawRoute(detailedRouteCoordinates);
    console.log("✅ Route drawn successfully");
  } catch (error) {
    console.error("❌ Error drawing route:", error);
  }

  // 5. ДОБАВЛЕНИЕ ПОРТОВ через менеджер
  try {
    console.log("📍 Step 5: Adding ports...");
    ContainerMapManager.addPorts(portsWithCoords);
    console.log("✅ Ports added successfully");
  } catch (error) {
    console.error("❌ Error adding ports:", error);
  }

  // 6. ЦЕНТРИРОВАНИЕ КАРТЫ
  try {
    console.log("📍 Step 6: Fitting bounds...");
    ContainerMapManager.fitBounds();
    console.log("✅ Bounds fitted successfully");
  } catch (error) {
    console.error("❌ Error fitting bounds:", error);
  }

  // 7. ДОБАВЛЕНИЕ КОРАБЛЯ (если есть даты)
  console.log("🔍 Step 7: Checking for ship dates...");
  console.log("🔍 window.latestShipment:", window.latestShipment);

  const shipment = window.latestShipment || {};
  const departureDate = shipment.departureDate;
  const arrivalDate = shipment.arrivalDate;

  console.log("🚢 Ship dates from shipment:", {
    departureDate,
    arrivalDate,
    fullShipment: shipment,
  });

  console.log("🔍 Condition check:", {
    hasDepartureDate: !!departureDate,
    hasArrivalDate: !!arrivalDate,
    hasRoutePoints: detailedRouteCoordinates.length > 1,
    willCreateShip: !!(
      departureDate &&
      arrivalDate &&
      detailedRouteCoordinates.length > 1
    ),
  });

  if (departureDate && arrivalDate && detailedRouteCoordinates.length > 1) {
    console.log("✅ All conditions met, creating ship...");
    const departure = new Date(departureDate);
    const arrival = new Date(arrivalDate);
    const now = new Date();

    console.log("📅 Parsed dates:", {
      departure: departure.toISOString(),
      arrival: arrival.toISOString(),
      now: now.toISOString(),
      totalJourneyMs: arrival - departure,
      elapsedMs: now - departure,
    });

    const progress = calculateShipProgress(departureDate, arrivalDate);
    console.log("📊 Ship progress calculated:", progress);

    const shipPosition = calculateCurrentShipPosition(
      detailedRouteCoordinates,
      progress
    );
    console.log("📍 Ship position calculated:", shipPosition);

    if (
      shipPosition &&
      isFinite(shipPosition.lat) &&
      isFinite(shipPosition.lng)
    ) {
      const shipMarker = ContainerMapManager.addShip(
        shipPosition.lat,
        shipPosition.lng
      );

      if (shipMarker) {
        shipMarker.bindPopup(`
                    <div class="text-sm">
                        <b>🚢 Current Position</b><br>
                        <small>Progress: ${(progress * 100).toFixed(
          1
        )}%</small><br>
                        <small>ETA: ${arrivalDate
            ? new Date(arrivalDate).toLocaleDateString()
            : "N/A"
          }</small><br>
                        <small>Lat: ${shipPosition.lat.toFixed(
            4
          )}, Lng: ${shipPosition.lng.toFixed(4)}</small>
                    </div>
                `);

        // 8. АНИМАЦИЯ КОРАБЛЯ (отключена - перезаписывает правильную позицию)
        /*
                const remainingTime = new Date(arrivalDate) - new Date();
                if (remainingTime > 0) {
                    const currentIndex = detailedRouteCoordinates.findIndex(point =>
                        Math.abs(point[0] - shipPosition.lat) < 0.1 &&
                        Math.abs(point[1] - shipPosition.lng) < 0.1
                    );

                    const remainingPath = currentIndex >= 0 
                        ? detailedRouteCoordinates.slice(currentIndex) 
                        : detailedRouteCoordinates;

                    console.log("🎬 Starting animation with", remainingPath.length, "points");
                    animateShipFromCurrentPosition(shipMarker, remainingPath, remainingTime);
                }
                */
        console.log("⚠️ Ship animation disabled - using static position");

        // Обновляем информацию о корабле в интерфейсе
        updateShipPositionInfo(
          progress,
          departureDate,
          arrivalDate,
          detailedRouteCoordinates
        );
      }
    } else {
      console.warn("❌ Invalid ship position:", shipPosition);
    }
  } else {
    console.warn("❌ Missing data for ship:", {
      hasDates: !!(departureDate && arrivalDate),
      routeLength: detailedRouteCoordinates.length,
    });
  }

  console.log("✅ Container map initialized successfully");
}

// =============================================================================
// СТАРАЯ ФУНКЦИЯ - НЕ ИСПОЛЬЗУЕТСЯ (DEPRECATED)
// Эта функция больше НЕ вызывается, оставлена только для справки

// Вспомогательная функция для расчета расстояния до сегмента
function calculateDistanceToSegment(
  pointLat,
  pointLng,
  segStartLat,
  segStartLng,
  segEndLat,
  segEndLng
) {
  const R = 6371;

  // Преобразуем координаты в радианы
  const pointLatRad = (pointLat * Math.PI) / 180;
  const pointLngRad = (pointLng * Math.PI) / 180;
  const segStartLatRad = (segStartLat * Math.PI) / 180;
  const segStartLngRad = (segStartLng * Math.PI) / 180;
  const segEndLatRad = (segEndLat * Math.PI) / 180;
  const segEndLngRad = (segEndLng * Math.PI) / 180;

  // Рассчитываем расстояние
  const dLat = pointLatRad - segStartLatRad;
  const dLng = pointLngRad - segStartLngRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(segStartLatRad) *
    Math.cos(pointLatRad) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}
const displayRouteWithWaypoints = async (
  originPortName,
  destPortName,
  currentProgress = 0,
  arrivalDate
) => {
  console.log(
    "Displaying detailed route for:",
    originPortName,
    "->",
    destPortName
  );

  if (modalMap) {
    modalMap.remove();
    modalMap = null;
  }

  modalMap = L.map("modal-map", {
    zoomControl: true,
    scrollWheelZoom: true,
    doubleClickZoom: true,
    touchZoom: true,
    boxZoom: true,
    keyboard: true,
    dragging: true,
    zoomSnap: 0.5,
    zoomDelta: 0.5,
    minZoom: 1,
    maxZoom: 10,
    worldCopyJump: false,
    maxBounds: [
      [-90, -180],
      [90, 180],
    ],
    maxBoundsViscosity: 1.0,
  });

  L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 18,
      subdomains: "abcd",
    }
  ).addTo(modalMap);

  const originCoords = findPortCoords(originPortName);
  const destCoords = findPortCoords(destPortName);

  const routeData = await fetchRouteFromAPI(originPortName, destPortName);
  const waypoints = routeData ? routeData.waypoints : null;
  const routeName = routeData ? routeData.routeName : null;

  if (originCoords && destCoords) {
    const originMarker = L.marker(originCoords, {
      icon: L.divIcon({
        className: "custom-port-marker origin-marker",
        html: '<div class="w-6 h-6 bg-red-500 rounded-full border-3 border-white shadow-lg flex items-center justify-center"><i class="fas fa-anchor text-white text-xs"></i></div>',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      }),
    }).addTo(modalMap).bindPopup(`
            <div class="text-sm">
                <b>🚢 Origin Port:</b><br>
                ${originPortName}<br>
                <small>${originCoords[0].toFixed(
      4
    )}°N, ${originCoords[1].toFixed(4)}°E</small>
            </div>
        `);

    const destMarker = L.marker(destCoords, {
      icon: L.divIcon({
        className: "custom-port-marker dest-marker",
        html: '<div class="w-6 h-6 bg-green-500 rounded-full border-3 border-white shadow-lg flex items-center justify-center"><i class="fas fa-flag-checkered text-white text-xs"></i></div>',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      }),
    }).addTo(modalMap).bindPopup(`
            <div class="text-sm">
                <b>🏁 Destination Port:</b><br>
                ${destPortName}<br>
                <small>${destCoords[0].toFixed(4)}°N, ${destCoords[1].toFixed(
      4
    )}°E</small>
            </div>
        `);

    let routePath;
    let isRealRoute = false;

    if (waypoints && waypoints.length > 1) {
      routePath = waypoints;
      isRealRoute = true;
      console.log("Using API waypoints for route:", waypoints.length, "points");
    } else {
      routePath = [originCoords, destCoords];
      console.log("Using direct route between ports");
    }

    // Рассчитываем текущую позицию корабля
    const shipment = window.latestShipment || {};
    const departureDate =
      shipment.departureDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 дней назад, если нет даты
    const calculatedPosition = calculateShipPosition(
      departureDate,
      arrivalDate,
      routePath,
      currentProgress
    );

    console.log(
      "⚠️ displayRouteWithWaypoints is deprecated - ship marker creation skipped"
    );

    const routeLine = L.polyline(routePath, {
      color: isRealRoute ? "#3b82f6" : "#9ca3af",
      weight: isRealRoute ? 4 : 3,
      opacity: 0.8,
      dashArray: isRealRoute ? null : "10, 10",
      lineJoin: "round",
    }).addTo(modalMap);

    // Анимация движения корабля
    const remainingTime = arrivalDate - new Date();
    if (remainingTime > 0) {
      animateShipFromCurrentPosition(
        shipMarker,
        routePath,
        calculatedPosition,
        remainingTime
      );
    } else {
      // Корабль прибыл
      shipMarker.setLatLng(routePath[routePath.length - 1]);
      shipMarker.setIcon(
        L.divIcon({
          className: "custom-ship-marker arrived",
          html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" width="24px" height="24px"><path d="M0 0h24v24H0z" fill="none"/><path d="M20 12c0-1.1-.9-2-2-2V7c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v3c-1.1 0-2 .9-2 2v5h1.33L6 19h1l.67-2h8.67l.66 2h1l.67-2H20v-5zm-4-2h-3V7h3v3zM8 7h3v3H8V7zm-2 5h12v3H6v-3z"/></svg>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        })
      );
    }

    const bounds = L.latLngBounds(routePath);
    modalMap.fitBounds(bounds, { padding: [50, 50] });
    setTimeout(function () {
      if (modalMap && modalMap.invalidateSize) {
        modalMap.invalidateSize();
      }
      if (window.ModalManager && typeof window.ModalManager.updateModalOverlayAlignment === 'function') {
        window.ModalManager.updateModalOverlayAlignment();
      }
    }, 120);

    const routeInfo = L.control({ position: "bottomleft" });
    routeInfo.onAdd = function (map) {
      const div = L.DomUtil.create("div", "route-info");
      let infoHTML = `
                <div class="bg-white p-3 rounded shadow-md text-xs">
                    <b>Route Info:</b><br>
                    📏 Distance: ${calculateDistance(routePath).toFixed(
        0
      )} km<br>
                    ⚓ Progress: ${(calculatedPosition.progress * 100).toFixed(
        1
      )}%<br>
            `;

      if (isRealRoute) {
        infoHTML += `
                    🗺️ ${routeName || "Real navigation route"}
                `;
      } else {
        infoHTML += `
                    📐 Direct route (approximation)<br>
                    <small>No specific route data available</small>
                `;
      }

      infoHTML += `</div>`;
      div.innerHTML = infoHTML;
      return div;
    };
    routeInfo.addTo(modalMap);
  } else if (originCoords) {
    modalMap.setView(originCoords, 6);
    L.marker(originCoords)
      .addTo(modalMap)
      .bindPopup(`<b>Origin Port:</b><br>${originPortName}`);
  } else if (destCoords) {
    modalMap.setView(destCoords, 6);
    L.marker(destCoords)
      .addTo(modalMap)
      .bindPopup(`<b>Destination Port:</b><br>${destPortName}`);
  } else {
    modalMap.setView([20, 0], 2);
  }

  L.control
    .zoom({
      position: "topright",
    })
    .addTo(modalMap);

  addResetZoomButton();
  setupMapEventHandlers();
};

// Вторая копия initContainerMapWithData удалена - используется только первая

async function updateTrackingPanel(containerData) {
  const mapContainer = document.getElementById("containerMap");
  if (!mapContainer) return;

  if (
    !containerData ||
    !containerData.route ||
    !Array.isArray(containerData.route)
  ) {
    console.warn("Invalid container data or route");
    return;
  }

  mapContainer.innerHTML = "";

  // Очищаем все предыдущие элементы карты
  if (window.simplePolyline) {
    window.simplePolyline.remove();
    window.simplePolyline = null;
  }
  if (window.portMarkers) {
    window.portMarkers.forEach((marker) => marker.remove());
    window.portMarkers = [];
  }
  if (window.containerMarker) {
    window.containerMarker.remove();
    window.containerMarker = null;
  }
  if (window.routeLine) {
    window.routeLine.remove();
    window.routeLine = null;
  }

  function hideWaiting() {
    try {
      const b = document.getElementById("fallbackBanner");
      const s = document.getElementById("fallbackBannerStatus");
      if (b) b.style.display = "none";
      if (s) s.style.display = "none";
    } catch (_) { }
  }

  if (containerMap) {
    try {
      containerMap.remove();
      console.log("🗺️ Removed existing map");
    } catch (e) {
      console.log("⚠️ Error removing map:", e);
    }
    containerMap = null;
  }

  // Полностью очищаем DOM-элемент от Leaflet
  mapContainer.innerHTML = "";
  mapContainer.className = mapContainer.className
    .replace(/leaflet-container/g, "")
    .trim();
  if (mapContainer._leaflet_id) {
    delete mapContainer._leaflet_id;
  }

  // Очищаем все глобальные переменные
  window.simplePolyline = null;
  window.portMarkers = [];
  window.containerMarker = null;
  window.routeLine = null;

  isUsingRealData = true;

  const trackingPanel = document.getElementById("trackingPanel");
  if (trackingPanel) {
    trackingPanel.style.display = "block";
  }

  const routeArray = Array.isArray(containerData?.route)
    ? containerData.route
    : Array.isArray(containerData?.data?.route)
      ? containerData.data.route
      : [];
  const cleanedRoute = routeArray
    .filter((p) => p && p.city)
    .map((p) => ({
      city: normalizeCityName(p.city),
      steps: Array.isArray(p.steps) ? p.steps : [],
      lat: p.lat || null,
      lng: p.lng || null,
    }));
  const normalizedData = { ...containerData, route: cleanedRoute };
  latestRouteNormalized = normalizedData;

  // Убираем рекурсивный вызов updateTrackingPanel
  latestRouteNormalized = normalizedData;
  routeStepsFlat = buildRouteSteps(normalizedData);
  currentLegIdx = findCurrentLegIndex(routeStepsFlat, new Date());

  containerMap = L.map("containerMap", {
    center: [45, -20],
    zoom: 3,
    zoomControl: true,
    scrollWheelZoom: true,
    attributionControl: false,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
  }).addTo(containerMap);

  const routeData = [];

  const hasRoute = Array.isArray(routeArray) && routeArray.length > 0;
  if (hasRoute) hideWaiting();
  if (!hasRoute) {
    // ❌ setTimeModeNY() removed - function doesn't exist
    const banner = document.getElementById("fallbackBanner");
    if (banner) banner.style.display = "none";
    const bannerStatus = document.getElementById("fallbackBannerStatus");
    if (bannerStatus) bannerStatus.style.display = "block";
    try {
      const shipment = window.latestShipment || {};
      if (!shipment.container) {
        const numEl = document.getElementById("containerNumber");
        if (numEl)
          numEl.textContent = `Container ${containerData.container_number || ""
            }`;
      }
      const originName = shipment.originPort || shipment.location_from || "";
      const destName = shipment.location_to || "";

      const normalize = (s) =>
        String(s || "")
          .toUpperCase()
          .replace(/[,]/g, "")
          .replace(/\s+/g, " ")
          .trim();

      const keyOrigin = normalize(originName);
      const keyDest = normalize(destName);

      const fallbackCoords = {
        SAVANNAH: { lat: 32.0809, lng: -81.0912 },
        "JEBEL ALI": { lat: 25.003, lng: 55.06 },
      };

      const lookup = (key) => {
        if (!key) return null;
        if (fallbackCoords[key]) return fallbackCoords[key];
        const found = Object.keys(fallbackCoords).find((k) => key.includes(k));
        return found ? fallbackCoords[found] : null;
      };

      let start = lookup(keyOrigin);
      let end = lookup(keyDest);

      if (!start && !end) {
        start = fallbackCoords["SAVANNAH"];
        end = fallbackCoords["JEBEL ALI"];
      } else if (start && !end) {
        end = fallbackCoords["JEBEL ALI"];
      } else if (!start && end) {
        start = fallbackCoords["SAVANNAH"];
      }

      if (!start && !end) {
        containerMap.setView([20, 0], 2);
        const note = L.control({ position: "topright" });
        note.onAdd = function () {
          const div = L.DomUtil.create("div");
          div.style.cssText =
            "background: rgba(255,255,255,0.9); padding: 8px 12px; border-radius: 8px; font-family: 'Poppins', sans-serif; font-size: 12px; color: #111827;";
          div.textContent = "No port coordinates available for fallback route";
          return div;
        };
        note.addTo(containerMap);
        return;
      }

      if (start && end && start.lat && start.lng && end.lat && end.lng) {
        const line = L.polyline(
          [
            [start.lat, start.lng],
            [end.lat, end.lng],
          ],
          { color: "#2563eb", weight: 3, opacity: 0.8 }
        ).addTo(containerMap);
        hideWaiting();
        try {
          const bounds = line.getBounds();
          if (
            bounds && typeof bounds.isValid === "function"
              ? bounds.isValid()
              : true
          ) {
            containerMap.fitBounds(bounds, {
              paddingTopLeft: [10, 90],
              paddingBottomRight: [10, 10],
            });
          }
        } catch (e) {
          console.warn("Error fitting bounds:", e);
        }

        const dep = shipment.departureDate
          ? new Date(shipment.departureDate)
          : null;
        const arr = shipment.arrivalDate
          ? new Date(shipment.arrivalDate)
          : null;
        if (
          dep instanceof Date &&
          !isNaN(dep) &&
          start &&
          start.lat &&
          start.lng
        ) {
          L.marker([start.lat, start.lng])
            .addTo(containerMap)
            .bindPopup(`Departure: ${dep.toLocaleDateString()}`);
        }
        if (arr instanceof Date && !isNaN(arr) && end && end.lat && end.lng) {
          L.marker([end.lat, end.lng])
            .addTo(containerMap)
            .bindPopup(`Arrival: ${arr.toLocaleDateString()}`);
        }

        const containerIcon = L.divIcon({
          className: "container-marker",
          html: `
                        <div style="position: relative; width: 32px; height: 32px;">
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 32px; height: 32px; border: 3px solid #10b981; border-radius: 50%; opacity: 0.3; animation: ping 2s ease-out infinite;"></div>
                            <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #10b981, #059669); border: 3px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4); position: relative; z-index: 2;">🚢</div>
                        </div>
                    `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        // Новый код: используем ContainerMapManager для создания корабля

        const updatePos = () => {
          const now = new Date();
          if (
            !(dep instanceof Date && !isNaN(dep)) ||
            !(arr instanceof Date && !isNaN(arr))
          ) {
            if (start && start.lat && start.lng) {
              containerMarker.setLatLng([start.lat, start.lng]);
            }
            return;
          }
          if (
            !start ||
            !start.lat ||
            !start.lng ||
            !end ||
            !end.lat ||
            !end.lng
          ) {
            console.warn("Invalid coordinates for position update");
            return;
          }
          const total = arr - dep;
          const elapsed = now - dep;
          let p = total > 0 ? elapsed / total : 0;
          if (p < 0) p = 0;
          if (p > 1) p = 1;
          const pos = {
            lat: start.lat + (end.lat - start.lat) * p,
            lng: start.lng + (end.lng - start.lng) * p,
          };
          const snapped = snapToPolyline(
            [
              { lat: start.lat, lng: start.lng },
              { lat: end.lat, lng: end.lng },
            ],
            pos.lat,
            pos.lng,
            containerMap
          );
          const stepMaxMeters = 3000;
          const nextPos = lastMarkerPos
            ? moveTowards(lastMarkerPos, snapped, stepMaxMeters, containerMap)
            : snapped;
          lastMarkerPos = nextPos;
          containerMarker.setLatLng([nextPos.lat, nextPos.lng]);
        };
        updatePos();
        setInterval(updatePos, 5000);
      } else {
        const single = start || end;
        if (single && single.lat && single.lng) {
          containerMap.setView([single.lat, single.lng], 4);
          const containerIcon = L.divIcon({
            className: "container-marker",
            html: "🚢",
          });
          containerMarker = L.marker([single.lat, single.lng], {
            icon: containerIcon,
          }).addTo(containerMap);
          containerMarker.bindPopup(
            single === start ? "Origin" : "Destination"
          );
        } else {
          console.warn("No valid coordinates for single port fallback");
          containerMap.setView([20, 0], 2);
        }
      }
    } catch (e) {
      console.log("Fallback route error", e);
    }
    return;
  }

  const uniquePorts = [];
  routeArray.forEach((p) => {
    const cityNorm = normalizeCityName(p.city);
    const last = uniquePorts[uniquePorts.length - 1];
    if (!last || normalizeCityName(last.city) !== cityNorm) {
      uniquePorts.push(p);
    }
  });

  const portsWithCoords = uniquePorts.filter(
    (p) =>
      p &&
      p.lat !== null &&
      p.lng !== null &&
      isFinite(p.lat) &&
      isFinite(p.lng)
  );
  if (portsWithCoords.length < 2) {
    console.warn("Not enough ports with valid coordinates");
    return;
  }

  const simpleRoute = portsWithCoords.map((p) => ({ lat: p.lat, lng: p.lng }));

  const simplePolyline = L.polyline(simpleRoute, {
    color: "#3b82f6",
    weight: 4,
    opacity: 0.8,
    dashArray: "15, 10",
  }).addTo(containerMap);

  window.simplePolyline = simplePolyline;

  window.portMarkers = [];
  portsWithCoords.forEach((port, index) => {
    const isStart = index === 0;
    const isEnd = index === portsWithCoords.length - 1;

    const portIcon = L.divIcon({
      className: "custom-div-icon",
      html: `
                <div style="
                    width: 32px;
                    height: 32px;
                    background: ${isStart ? "#ef4444" : isEnd ? "#10b981" : "#f59e0b"
        };
                    border: 3px solid white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: bold;
                    font-size: 18px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                ">${isStart ? "⚓" : isEnd ? "🏁" : index + 1}</div>
            `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    const marker = L.marker([port.lat, port.lng], { icon: portIcon }).addTo(
      containerMap
    );
    marker.bindPopup(`
            <div style="font-family: 'Poppins', sans-serif;">
                <strong>${port.city}</strong><br>
                ${port.steps && port.steps.length > 0
        ? port.steps
          .map(
            (step) => `${step.action_type}: ${step.action_date}`
          )
          .join("<br>")
        : "No steps available"
      }
            </div>
        `);

    window.portMarkers.push(marker);
  });

  try {
    const bounds = simplePolyline.getBounds();
    if (
      bounds && typeof bounds.isValid === "function" ? bounds.isValid() : true
    ) {
      containerMap.fitBounds(bounds, {
        paddingTopLeft: [10, 90],
        paddingBottomRight: [10, 10],
        maxZoom: 6,
      });
    }
  } catch (e) {
    console.warn("Error fitting bounds for simple route:", e);
    // Fallback: устанавливаем центр между первым и последним портом
    if (simpleRoute.length >= 2) {
      const centerLat =
        (simpleRoute[0][0] + simpleRoute[simpleRoute.length - 1][0]) / 2;
      const centerLng =
        (simpleRoute[0][1] + simpleRoute[simpleRoute.length - 1][1]) / 2;
      containerMap.setView([centerLat, centerLng], 4);
    }
  }

  // Создаем анимированный маркер контейнера
  const animatedContainerIcon = L.divIcon({
    className: "container-marker",
    html: `
            <div style="position: relative; width: 32px; height: 32px;">
                <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 32px; height: 32px; border: 3px solid #10b981; border-radius: 50%; opacity: 0.3; animation: ping 2s ease-out infinite;"></div>
                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #10b981, #059669); border: 3px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4); position: relative; z-index: 2;">🚢</div>
            </div>
        `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

  const removeSimpleRoute = () => {
    if (window.simplePolyline) {
      window.simplePolyline.remove();
      window.simplePolyline = null;
    }

    if (window.portMarkers) {
      window.portMarkers.forEach((marker) => marker.remove());
      window.portMarkers = [];
    }

    if (window.containerMarker) {
      window.containerMarker.remove();
      window.containerMarker = null;
    }
  };

  // Запрашиваем детальные морские маршруты сразу после создания простого маршрута
  // Убираем задержку - карта загружается сразу

  nameToIndexMap = {};
  uniquePorts.forEach((port, index) => {
    const coords =
      port.lat && port.lng ? { lat: port.lat, lng: port.lng } : null;
    routeData.push({
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
      name: port.city,
      steps: port.steps,
    });
    nameToIndexMap[normalizeCityName(port.city)] = index;
  });

  let seaPolylinePoints = [];
  try {
    if (routeData.length >= 2) {
      const segments = [];
      for (let i = 0; i < routeData.length - 1; i++) {
        const fromPort = uniquePorts[i]?.city || routeData[i].name;
        const toPort = uniquePorts[i + 1]?.city || routeData[i + 1].name;
        segments.push({ from: fromPort, to: toPort });
      }
      const fetchedSegments = await Promise.all(
        segments.map(async (s) => {
          try {
            const url = `/api/sea-route?from_port=${encodeURIComponent(
              s.from
            )}&to_port=${encodeURIComponent(s.to)}`;
            const resp = await fetch(url, {
              headers: { Accept: "application/json" },
            });
            if (!resp.ok) return [];
            const json = await resp.json();
            const routes = json?.data?.routes;
            let waypoints =
              Array.isArray(routes) && routes.length > 0
                ? routes[0]?.waypoints || []
                : [];
            if (
              (!waypoints || waypoints.length === 0) &&
              Array.isArray(routes) &&
              routes.length > 1
            ) {
              for (
                let i = 1;
                i < routes.length && waypoints.length === 0;
                i++
              ) {
                if (
                  Array.isArray(routes[i]?.waypoints) &&
                  routes[i].waypoints.length
                ) {
                  waypoints = routes[i].waypoints;
                }
              }
            }
            const clean = [];
            for (const w of waypoints) {
              const lat =
                typeof w?.lat === "string" ? parseFloat(w.lat) : w?.lat;
              const lng =
                typeof w?.lng === "string" ? parseFloat(w.lng) : w?.lng;
              if (isFinite(lat) && isFinite(lng)) clean.push({ lat, lng });
            }
            return clean;
          } catch (_) {
            return [];
          }
        })
      );
      fetchedSegments.forEach((pts, idx) => {
        if (!Array.isArray(pts) || pts.length === 0) return;
        if (idx === 0) {
          seaPolylinePoints = pts.slice();
        } else {
          const start = pts[0];
          const prev = seaPolylinePoints[seaPolylinePoints.length - 1];
          const same =
            prev &&
            start &&
            Math.abs(prev.lat - start.lat) < 1e-6 &&
            Math.abs(prev.lng - start.lng) < 1e-6;
          seaPolylinePoints.push(...(same ? pts.slice(1) : pts));
        }
      });

      if (seaPolylinePoints.length < 2) {
        seaPolylinePoints = routeData
          .filter(
            (p) =>
              p &&
              p.lat !== null &&
              p.lng !== null &&
              isFinite(p.lat) &&
              isFinite(p.lng)
          )
          .map((p) => ({ lat: p.lat, lng: p.lng }));
      }
    }
  } catch (_) {
    seaPolylinePoints = routeData
      .filter(
        (p) =>
          p &&
          p.lat !== null &&
          p.lng !== null &&
          isFinite(p.lat) &&
          isFinite(p.lng)
      )
      .map((p) => ({ lat: p.lat, lng: p.lng }));
  }

  seaPolylinePoints = (seaPolylinePoints || []).filter(
    (p) => p && isFinite(p.lat) && isFinite(p.lng)
  );
  if (seaPolylinePoints.length < 2) {
    seaPolylinePoints = routeData
      .map((p) => ({ lat: p.lat, lng: p.lng }))
      .filter((p) => p && isFinite(p.lat) && isFinite(p.lng));
  }

  const startPort = routeData[0];
  const endPort = routeData[routeData.length - 1];

  if (!startPort || !endPort) {
    console.warn("No valid start or end ports");
    return;
  }
  const addEndpointIfFar = (pt, arr, atStart) => {
    if (!pt || !pt.lat || !pt.lng || arr.length === 0) return arr;
    const ref = atStart ? arr[0] : arr[arr.length - 1];
    if (!ref || !ref.lat || !ref.lng) return arr;
    const dLat = ref.lat - pt.lat;
    const dLng = ref.lng - pt.lng;
    const dist2 = dLat * dLat + dLng * dLng;
    if (dist2 > 0.5) {
      return atStart ? [pt, ...arr] : [...arr, pt];
    }
    return arr;
  };
  seaPolylinePoints = addEndpointIfFar(startPort, seaPolylinePoints, true);
  seaPolylinePoints = addEndpointIfFar(endPort, seaPolylinePoints, false);

  let seaLineLatLngs = seaPolylinePoints.map((p) => [p.lat, p.lng]);
  seaLineLatLngs = seaLineLatLngs.filter(
    (pt) =>
      Array.isArray(pt) && pt.length === 2 && isFinite(pt[0]) && isFinite(pt[1])
  );
  if (seaLineLatLngs.length < 2) {
    console.warn("No valid polyline points to draw (after pair validation)");
    return;
  }
  try {
    window.seaPolylinePoints = seaPolylinePoints.slice();
  } catch (_) { }

  const cityToNearestIndex = {};
  if (routeData.length >= 2) {
    routeData.forEach((port, idx) => {
      const projected = Math.round(
        (idx * (seaPolylinePoints.length - 1)) / (routeData.length - 1)
      );
      cityToNearestIndex[normalizeCityName(port.name)] = projected;
    });
  } else if (routeData.length === 1) {
    cityToNearestIndex[normalizeCityName(routeData[0].name)] = 0;
  }

  nameToIndexMap = cityToNearestIndex;
  latestRouteData = seaPolylinePoints;
  routeData.forEach((port) => {
    const idx = cityToNearestIndex[normalizeCityName(port.name)];
    if (typeof idx === "number" && latestRouteData[idx]) {
      port.lat = latestRouteData[idx].lat;
      port.lng = latestRouteData[idx].lng;
    }
  });

  if (
    !Array.isArray(seaLineLatLngs) ||
    seaLineLatLngs.length < 2 ||
    seaLineLatLngs.some(
      (pt) =>
        !Array.isArray(pt) ||
        pt.length !== 2 ||
        !isFinite(pt[0]) ||
        !isFinite(pt[1])
    )
  ) {
    console.warn("No valid polyline points to draw");
    return;
  }

  removeSimpleRoute();

  routeLine = L.polyline(seaLineLatLngs, {
    color: "#3b82f6",
    weight: 4,
    opacity: 0.8,
    dashArray: "15, 10",
  }).addTo(containerMap);
  try {
    window.routeLine = routeLine;
  } catch (_) { }

  try {
    const bounds = routeLine.getBounds();
    if (
      bounds && typeof bounds.isValid === "function" ? bounds.isValid() : true
    ) {
      containerMap.fitBounds(bounds, {
        paddingTopLeft: [10, 90],
        paddingBottomRight: [10, 10],
        maxZoom: 6,
      });
    } else if (seaLineLatLngs && seaLineLatLngs.length) {
      const lb = L.latLngBounds(seaLineLatLngs);
      containerMap.fitBounds(lb, {
        paddingTopLeft: [10, 90],
        paddingBottomRight: [10, 10],
        maxZoom: 6,
      });
    }
  } catch (_) { }

  routeData.forEach((port, index) => {
    const isStart = index === 0;
    const isEnd = index === routeData.length - 1;

    const portIcon = L.divIcon({
      className: "custom-div-icon",
      html: `
                <div style="
                    width: 32px;
                    height: 32px;
                    background: ${isStart ? "#ef4444" : isEnd ? "#10b981" : "#f59e0b"
        };
                    border: 3px solid white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 18px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                ">
                    ${index + 1}
                </div>
            `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    const projectedIdx = nameToIndexMap[normalizeCityName(port.name)];
    const projected =
      typeof projectedIdx === "number" && seaPolylinePoints[projectedIdx]
        ? seaPolylinePoints[projectedIdx]
        : null;
    if (!projected) return;
    const mLat = projected.lat;
    const mLng = projected.lng;
    const marker = L.marker([mLat, mLng], {
      icon: portIcon,
    }).addTo(containerMap);

    let popupContent = `
            <div style="min-width: 200px; padding: 10px;">
                <h3 style="margin: 0 0 10px 0; color: #1f2937; font-size: 16px;">${port.name
      }</h3>
                <div style="font-size: 14px; color: #000000; margin-bottom: 10px;">
                    ${isStart
        ? "Origin Port"
        : isEnd
          ? "Destination Port"
          : "Intermediate Port"
      }
                </div>
        `;

    port.steps.forEach((step) => {
      popupContent += `
                <div style="margin: 8px 0; padding: 8px; background: #f8fafc; border-left: 4px solid #3b82f6; border-radius: 4px;">
                    <div style="color: #374151; margin-bottom: 4px;">${step.action_type}</div>
                    <div style="font-size: 14px; color: #000000;">${step.action_date}</div>
                </div>
            `;
    });

    popupContent += "</div>";
    marker.bindPopup(popupContent);
  });

  const currentPosition = (function () {
    try {
      if (
        Array.isArray(routeStepsFlat) &&
        routeStepsFlat.length > 1 &&
        routeData.length > 1
      ) {
        const now = new Date();
        currentLegIdx = Math.max(
          currentLegIdx,
          findCurrentLegIndex(routeStepsFlat, now)
        );
        const aCity = routeStepsFlat[currentLegIdx].city;
        const bCity = routeStepsFlat[currentLegIdx + 1].city;
        const aIdx = getRouteIndexByCity(aCity);
        const bIdx = getRouteIndexByCity(bCity);
        if (aIdx >= 0 && bIdx >= 0) {
          const a = routeData[aIdx];
          const b = routeData[bIdx];
          const aTime = routeStepsFlat[currentLegIdx].date;
          const bTime = routeStepsFlat[currentLegIdx + 1].date;
          const total = Math.max(1, bTime - aTime);
          const elapsed = Math.max(0, Math.min(total, now - aTime));
          const t = elapsed / total;
          const segment = routeData.slice(
            Math.min(aIdx, bIdx),
            Math.max(aIdx, bIdx) + 1
          );
          const pos = interpolateAlongPolyline(segment, t);
          const snapped = snapToPolyline(
            segment,
            pos.lat,
            pos.lng,
            containerMap
          );
          return snapped;
        }
      }
    } catch (_) { }
    return { lat: routeData[0]?.lat || 0, lng: routeData[0]?.lng || 0 };
  })();

  const containerIcon = L.divIcon({
    className: "container-marker",
    html: `
            <div style="
                position: relative;
                width: 32px;
                height: 32px;
            ">
                <div style="
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 32px;
                    height: 32px;
                    border: 3px solid #10b981;
                    border-radius: 50%;
                    opacity: 0.3;
                    animation: ping 2s ease-out infinite;
                "></div>
                <div style="
                    width: 32px;
                    height: 32px;
                    background: linear-gradient(135deg, #10b981, #059669);
                    border: 3px solid white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 16px;
                    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
                    position: relative;
                    z-index: 2;
                ">
                    🚢
                </div>
            </div>
        `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

  const snappedInitial = snapToPolyline(
    latestRouteData && latestRouteData.length ? latestRouteData : routeData,
    currentPosition.lat,
    currentPosition.lng,
    containerMap
  );
  lastMarkerPos = { lat: snappedInitial.lat, lng: snappedInitial.lng };
  containerMarker = L.marker([snappedInitial.lat, snappedInitial.lng], {
    icon: containerIcon,
  }).addTo(containerMap);

  containerMarker.bindPopup(`
        <div style="text-align: center; padding: 8px;">
            <h3 style="margin: 0 0 8px 0; color: #1f2937; font-size: 14px;">🚢 ${containerData.container_number
    }</h3>
            <div style="margin: 6px 0; padding: 6px; background: #f0f9ff; border-radius: 4px;">
                <div style="color: #0369a1; font-size: 12px;">Current Position</div>
                <div style="font-size: 12px; color: #000000; margin-top: 2px;">
                    Lat: ${currentPosition.lat.toFixed(
      4
    )}, Lng: ${currentPosition.lng.toFixed(4)}
                </div>
            </div>
            <div style="color: #10b981; margin-top: 6px; font-size: 12px;">🌊 In Transit</div>
            <div style="font-size: 12px; color: #000000; margin-top: 4px;">
                ETA: ${containerData.arrival_date}
            </div>
        </div>
    `);

  try {
    const group = new L.featureGroup([routeLine]);
    containerMap.fitBounds(group.getBounds().pad(0.02));
  } catch (_) {
    try {
      containerMap.setView([45, -20], 3);
    } catch (_) { }
  }

  if (routeUpdateTimer) clearInterval(routeUpdateTimer);
  routeUpdateTimer = setInterval(() => {
    try {
      if (!containerMarker) return;
      if (
        Array.isArray(routeStepsFlat) &&
        routeStepsFlat.length > 1 &&
        latestRouteData.length > 1
      ) {
        const now = new Date();
        currentLegIdx = Math.max(
          currentLegIdx,
          findCurrentLegIndex(routeStepsFlat, now)
        );
        const aCity = routeStepsFlat[currentLegIdx].city;
        const bCity = routeStepsFlat[currentLegIdx + 1].city;
        const aIdx = getRouteIndexByCity(aCity);
        const bIdx = getRouteIndexByCity(bCity);
        if (aIdx >= 0 && bIdx >= 0) {
          const a = latestRouteData[Math.min(aIdx, bIdx)];
          const b = latestRouteData[Math.max(aIdx, bIdx)];
          const aTime = routeStepsFlat[currentLegIdx].date;
          const bTime = routeStepsFlat[currentLegIdx + 1].date;
          const total = Math.max(1, bTime - aTime);
          const elapsed = Math.max(0, Math.min(total, now - aTime));
          const t = elapsed / total;
          const segment = latestRouteData.slice(
            Math.min(aIdx, bIdx),
            Math.max(aIdx, bIdx) + 1
          );
          const pos = interpolateAlongPolyline(segment, t);
          const snapped = snapToPolyline(
            segment,
            pos.lat,
            pos.lng,
            containerMap
          );
          const stepMaxMeters = 3000;
          const nextPos = lastMarkerPos
            ? moveTowards(lastMarkerPos, snapped, stepMaxMeters, containerMap)
            : snapped;
          lastMarkerPos = nextPos;
          containerMarker.setLatLng([nextPos.lat, nextPos.lng]);
        }
      }
    } catch (_) { }
  }, 5000);

  startTrackingUpdates();

  try {
    fetchExternalCarrier(
      containerData.container_number || "",
      containerData.company || ""
    );
  } catch (_) { }
}

function findPortCoords(portName) {
  if (!portName) return null;

  // Используем тот же объект portCoordinates что и в mainbrowser.js
  const key = portName.toLowerCase().split(",")[0].trim();
  return portCoordinates[key] || null;
}

function calculateCurrentPosition(containerData) {
  const shipment = window.latestShipment || {};
  const departureDate = shipment.departureDate;
  const arrivalDate = shipment.arrivalDate;

  if (!departureDate || !arrivalDate) {
    return { lat: 0, lng: 0 };
  }

  const progress = calculateProgressBasedOnTime(departureDate, arrivalDate);

  // Используем реальные точки маршрута из API, если они есть
  if (containerData.route && containerData.route.length > 0) {
    const routePoints = containerData.route
      .filter((port) => port.lat && port.lng)
      .map((port) => [port.lat, port.lng]);

    if (routePoints.length > 1) {
      return interpolateAlongPolyline(routePoints, progress);
    }
  }

  // Fallback: используем координаты портов из shipment
  const originPort = shipment.originPort;
  const destinationPort = shipment.destinationPort;

  const originCoords = findPortCoords(originPort);
  const destCoords = findPortCoords(destinationPort);

  if (originCoords && destCoords) {
    return {
      lat: originCoords[0] + (destCoords[0] - originCoords[0]) * progress,
      lng: originCoords[1] + (destCoords[1] - originCoords[1]) * progress,
    };
  }

  return { lat: 0, lng: 0 };
}

// Helper function to check URL availability
async function checkPhotoUrlAvailability(url) {
  try {
    console.log(`🔍 Checking photo URL: ${url}`);
    const response = await fetch(url, {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-cache'
    });
    // With no-cors, we can't check the actual status, so we assume it's available
    // The actual check will happen when the user clicks "Open"
    console.log(`✅ Photo URL assumed available (no-cors): ${url}`);
    return true;
  } catch (error) {
    console.log(`❌ URL is not available: ${url}`, error);
    return false;
  }
}

// Helper function to get auction photos data via CORS proxy
async function getAuctionPhotosData(url) {
  try {
    const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);

    if (response.ok) {
      const data = await response.json();

      // Check if API returned an error message (e.g., "Data for this VIN not found")
      if (data.detail) {
        console.log("⚠️ API returned detail message:", data.detail);
        return null;
      }

      // Check if data has the expected structure
      if (!data.photos) {
        console.log("⚠️ API response missing photos array");
        return null;
      }

      return data;
    }
    return null;
  } catch (error) {
    console.log("Could not get auction photo data:", error);
    return null;
  }
}

// Helper function to create auction gallery page (matching filefrombrowser.js structure)
function createAuctionGalleryPage(photoData) {
  const fullPhotoUrls = photoData.photos.map(
    (photo) => `https://auctionpics.mtlworld.win${photo}`
  );

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Auction Photos</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                background: #000;
                color: #fff;
                font-family: Arial, sans-serif;
                overflow: hidden;
                height: 100vh;
            }
            
            .gallery {
                height: 100vh;
                display: flex;
                flex-direction: column;
            }
            
            .main-image-container {
                flex: 1;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
                background: #000;
                overflow: hidden;
            }
            
            .image-wrapper {
                position: relative;
                max-width: 100%;
                max-height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            .main-image {
                max-width: 100%;
                max-height: 100vh;
                object-fit: contain;
                display: block;
            }
            
            .thumbnails {
                height: 100px;
                display: flex;
                gap: 8px;
                padding: 10px;
                overflow-x: auto;
                background: #111;
                align-items: center;
                flex-shrink: 0;
            }
            
            .thumbnails::-webkit-scrollbar {
                height: 4px;
            }
            
            .thumbnails::-webkit-scrollbar-track {
                background: #333;
            }
            
            .thumbnails::-webkit-scrollbar-thumb {
                background: #666;
            }
            
            .thumbnail {
                width: 80px;
                height: 60px;
                object-fit: cover;
                cursor: pointer;
                opacity: 0.6;
                transition: opacity 0.2s ease;
                border: 2px solid transparent;
                flex-shrink: 0;
            }
            
            .thumbnail:hover {
                opacity: 0.8;
            }
            
            .thumbnail.active {
                opacity: 1;
                border-color: #fff;
            }
            
            .nav-btn {
                position: absolute;
                top: 50%;
                transform: translateY(-50%);
                background: rgba(255, 255, 255, 0.1);
                border: none;
                width: 50px;
                height: 50px;
                border-radius: 50%;
                color: #fff;
                font-size: 20px;
                cursor: pointer;
                transition: background 0.2s ease;
                backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10;
            }
            
            .nav-btn:hover {
                background: rgba(255, 255, 255, 0.2);
            }
            
            .nav-btn:disabled {
                opacity: 0.3;
                cursor: not-allowed;
            }
            
            .prev-btn {
                left: 20px;
            }
            
            .next-btn {
                right: 20px;
            }
            
            .counter {
                position: absolute;
                top: 20px;
                right: 20px;
                background: rgba(0, 0, 0, 0.5);
                padding: 5px 10px;
                border-radius: 15px;
                font-size: 14px;
                color: #ccc;
                z-index: 10;
            }
            
            .close-btn {
                position: absolute;
                top: 20px;
                left: 20px;
                background: rgba(0, 0, 0, 0.5);
                border: none;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                color: #fff;
                font-size: 18px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10;
            }
            
            .close-btn:hover {
                background: rgba(0, 0, 0, 0.7);
            }
            
            .loading {
                color: #ccc;
                font-size: 16px;
            }
            
            .main-image-container {
                min-height: calc(100vh - 100px);
            }
            
            .thumbnails {
                height: 100px;
                min-height: 100px;
            }
        </style>
    </head>
    <body>
        <div class="gallery">
            <div class="main-image-container" id="mainImageContainer">
                <button class="close-btn" onclick="window.close()">x</button>
                <div class="counter" id="counter">1 / ${fullPhotoUrls.length}</div>
                <button class="nav-btn prev-btn" id="prevBtn"><</button>
                <button class="nav-btn next-btn" id="nextBtn">></button>
                <div class="image-wrapper" id="imageWrapper">
                    <div class="loading">Loading...</div>
                </div>
            </div>
            
            <div class="thumbnails" id="thumbnails">
                ${fullPhotoUrls.map((url, index) => `
                    <img src="${url}" 
                         class="thumbnail ${index === 0 ? 'active' : ''}" 
                         data-index="${index}"
                         alt=""
                         onerror="this.style.display='none'"
                         loading="lazy">
                `).join('')}
            </div>
        </div>
    
        <script>
            const photos = ${JSON.stringify(fullPhotoUrls)};
            let currentIndex = 0;
            
            const mainImageContainer = document.getElementById('mainImageContainer');
            const imageWrapper = document.getElementById('imageWrapper');
            const thumbnails = document.getElementById('thumbnails');
            const prevBtn = document.getElementById('prevBtn');
            const nextBtn = document.getElementById('nextBtn');
            const counter = document.getElementById('counter');
            
            function showImage(index) {
                currentIndex = index;
                
                imageWrapper.innerHTML = '<div class="loading">Loading...</div>';
                
                const img = new Image();
                img.className = 'main-image';
                img.src = photos[index];
                img.alt = '';
                
                img.onload = function() {
                    imageWrapper.innerHTML = '';
                    imageWrapper.appendChild(img);
                    
                    const containerWidth = mainImageContainer.clientWidth;
                    const containerHeight = mainImageContainer.clientHeight;
                    const imgWidth = img.naturalWidth;
                    const imgHeight = img.naturalHeight;
                    
                    const isPortrait = imgHeight > imgWidth;
                    
                    if (isPortrait) {
                        img.style.maxHeight = '90vh';
                        img.style.width = 'auto';
                    } else {
                        img.style.maxWidth = '90vw';
                        img.style.height = 'auto';
                    }
                };
                
                img.onerror = function() {
                    imageWrapper.innerHTML = '<div class="loading">Error loading image</div>';
                };
                
                document.querySelectorAll('.thumbnail').forEach((thumb, i) => {
                    thumb.classList.toggle('active', i === index);
                });

                counter.textContent = \`\${index + 1} / \${photos.length}\`;
                
                prevBtn.disabled = index === 0;
                nextBtn.disabled = index === photos.length - 1;

                const activeThumb = document.querySelector(\`.thumbnail[data-index="\${index}"]\`);
                if (activeThumb) {
                    activeThumb.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                        inline: 'center'
                    });
                }
            }
            
            function nextImage() {
                if (currentIndex < photos.length - 1) {
                    showImage(currentIndex + 1);
                }
            }
            
            function prevImage() {
                if (currentIndex > 0) {
                    showImage(currentIndex - 1);
                }
            }
            
            prevBtn.addEventListener('click', prevImage);
            nextBtn.addEventListener('click', nextImage);
            
            thumbnails.addEventListener('click', (e) => {
                const thumbnail = e.target.closest('.thumbnail');
                if (thumbnail) {
                    showImage(parseInt(thumbnail.dataset.index));
                }
            });
            
            document.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowRight') nextImage();
                if (e.key === 'ArrowLeft') prevImage();
                if (e.key === 'Escape') window.close();
            });
            
            let touchStartX = 0;
            mainImageContainer.addEventListener('touchstart', (e) => {
                touchStartX = e.touches[0].clientX;
            });
            
            mainImageContainer.addEventListener('touchend', (e) => {
                const touchEndX = e.changedTouches[0].clientX;
                const diff = touchStartX - touchEndX;
                
                if (Math.abs(diff) > 50) {
                    if (diff > 0) nextImage();
                    else prevImage();
                }
            });
            
            window.addEventListener('resize', () => {
                const currentImg = imageWrapper.querySelector('.main-image');
                if (currentImg) {
                    currentImg.style.margin = 'auto';
                }
            });
            
            showImage(0);
        </script>
    </body>
    </html>
    `;

  const blob = new Blob([html], { type: "text/html" });
  return URL.createObjectURL(blob);
}

// Function to copy link to clipboard
function copyPhotoLink(link) {
  navigator.clipboard
    .writeText(link)
    .then(() => {
      console.log("Link Copied:", link);
      alert("The link was copied successfully");
    })
    .catch((err) => {
      console.error("Link Error:", err);
    });
}

// Function to open auction photos in a gallery view
async function openAuctionPhotos(vin) {
  if (!vin) {
    console.warn("openAuctionPhotos called without VIN");
    return;
  }

  console.log("🖼️ Opening auction photos gallery for VIN:", vin);

  try {
    // Use API endpoint for auction photos
    const auctionPhotoUrl = `https://auctionpics.mtlworld.win/api/photos/${vin}`;

    let auctionData = null;

    // Fetch auction photo data via CORS proxy
    try {
      auctionData = await getAuctionPhotosData(auctionPhotoUrl);
      if (auctionData) {
        console.log("✅ Got auction data from auctionpics.mtlworld.win");
      }
    } catch (e) {
      console.log("❌ Could not fetch auction data:", e);
    }

    // Check if data was received and has photos
    if (!auctionData) {
      alert('❌ No auction data found for this VIN.\nThe photos may not be available yet.');
      console.log("❌ No auction data received");
      return;
    }

    if (!auctionData.photos || !Array.isArray(auctionData.photos) || auctionData.photos.length === 0) {
      alert('📷 No auction photos available for this VIN.\nPhotos may not have been uploaded yet.');
      console.log("❌ No auction photos in data");
      return;
    }

    console.log(`📸 Found ${auctionData.photos.length} auction photos`);

    // Create and open gallery page
    const galleryHtml = createAuctionGalleryPage(auctionData);
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(galleryHtml);
      newWindow.document.close();
    } else {
      alert('⚠️ Please allow pop-ups to view the photo gallery');
    }
  } catch (error) {
    console.error("❌ Error opening auction photos:", error);
    alert('❌ Error loading auction photos.\nPlease try again later.');
  }
}

// Function to update the photos section with auction and received photos
async function updatePhotoSection(vin, originPort = '') {
  if (!vin) {
    console.warn("updatePhotoSection called without VIN");
    return;
  }

  const photosContainer = document.getElementById("photosContainer");
  if (!photosContainer) {
    console.warn("photosContainer element not found");
    return;
  }

  console.log('🖼️ updatePhotoSection called with:', { vin, originPort });

  try {
    // Get origin port if not provided
    if (!originPort) {
      const originPortElement = document.getElementById("modal-origin-port");
      originPort = originPortElement ? originPortElement.textContent : '';
    }

    // Determine photo URLs based on origin port (like in filefrombrowser.js)
    let photoUrl = '';

    // Auction URL - API endpoint for auction photos
    const aucUrl = `https://auctionpics.mtlworld.win/api/photos/${vin}`;

    if (originPort && (originPort.toLowerCase().includes('new york') || originPort.toLowerCase().includes('ny'))) {
      // For New York - received photos
      photoUrl = `https://valetapp.pro/v/${vin}`;
      console.log('📍 Using New York received photo URL:', { photoUrl, aucUrl });
    } else {
      // For other ports - received photos
      photoUrl = `https://media.mtlworld.win/v/${vin}`;
      console.log('📍 Using default received photo URL:', { photoUrl, aucUrl });
    }

    // Check photo availability
    const [isPhotoAvailable, isAucAvailable] = await Promise.all([
      checkPhotoUrlAvailability(photoUrl),
      checkPhotoUrlAvailability(aucUrl)
    ]);

    console.log('✅ Photo availability:', { isPhotoAvailable, isAucAvailable });

    // Get auction photos data if available
    let auctionData = null;
    let firstAuctionPhotoUrl = '/static/images/auc.jpg';
    if (isAucAvailable) {
      auctionData = await getAuctionPhotosData(aucUrl);
      console.log('📸 Auction data:', auctionData);

      // Get first auction photo URL from API
      if (auctionData && auctionData.photos && Array.isArray(auctionData.photos) && auctionData.photos.length > 0) {
        const firstPhotoPath = auctionData.photos[0];
        firstAuctionPhotoUrl = `https://auctionpics.mtlworld.win${firstPhotoPath}`;
        console.log('🎯 First auction photo:', firstAuctionPhotoUrl);
      }

      // Populate auction and delivery information from API data (like in filefrombrowser.js)
      if (auctionData) {
        const setText = (id, text) => {
          const el = document.getElementById(id);
          if (el) el.innerText = text || 'N/A';
        };
        setText('modal-auction', auctionData.auction || 'N/A');
        setText('modal-delivery', auctionData.location_to || 'N/A');
        console.log('📋 Updated auction info:', { auction: auctionData.auction, location_to: auctionData.location_to });
      }
    }

    // Use second auction photo as background for received photos card
    let firstReceivedPhotoUrl = '/static/images/car.jpg';

    // Get second auction photo URL from API if available
    if (auctionData && auctionData.photos && Array.isArray(auctionData.photos) && auctionData.photos.length > 1) {
      const secondPhotoPath = auctionData.photos[1];
      const secondAuctionPhotoUrl = `https://auctionpics.mtlworld.win${secondPhotoPath}`;
      firstReceivedPhotoUrl = secondAuctionPhotoUrl;
      console.log('🎯 Using second auction photo as received photo background:', firstReceivedPhotoUrl);
    }

    // Clear container
    photosContainer.innerHTML = "";

    // Create wrapper for horizontal grid layout (2 columns)
    const photosWrapper = document.createElement('div');
    photosWrapper.className = 'grid grid-cols-2 gap-4';

    // Auction Photos Card
    const auctionCard = document.createElement('div');
    auctionCard.className = 'photo-card';

    // Check if auction data has photos
    const hasAuctionPhotos = auctionData && auctionData.photos && Array.isArray(auctionData.photos) && auctionData.photos.length > 0;

    if (isAucAvailable && hasAuctionPhotos) {
      // Create blob URL for gallery page (like in filefrombrowser.js)
      const galleryPageUrl = createAuctionGalleryPage(auctionData);

 auctionCard.innerHTML = `
        <div class="photo-card-image photo-card-compact" style="background-image: url('${firstAuctionPhotoUrl}');">
          <div class="photo-overlay">
            <span class="photo-label"><i class="fas fa-gavel"></i> Auction Photos</span>
          </div>
        </div>
        <div class="photo-card-actions">
          <button onclick="copyPhotoLink('${aucUrl}')" class="photo-btn photo-btn-text" title="Copy Link">
            <i class="fas fa-copy"></i> <span class="btn-text">Copy</span>
          </button>
          <a href="${galleryPageUrl}" target="_blank" class="photo-btn photo-btn-text" title="Open Photos">
            <i class="fas fa-images"></i> <span class="btn-text">Open</span>
          </a>
        </div>
      `;
      photosWrapper.appendChild(auctionCard);
    } else if (isAucAvailable && !auctionData) {
      // API responded but returned error (detail: "Data for this VIN not found")
      auctionCard.innerHTML = `
        <div class="photo-card-image photo-card-compact photo-card-disabled" style="background-image: url('/static/images/auc.jpg');">
          <div class="photo-overlay">
            <span class="photo-label"><i class="fas fa-gavel"></i> Auction Photos</span>
            <span class="photo-status">No Photos Found</span>
          </div>
        </div>
        
      `;
      photosWrapper.appendChild(auctionCard);
    } else if (isAucAvailable && auctionData && !hasAuctionPhotos) {
      // API responded with data but no photos in array
      auctionCard.innerHTML = `
        <div class="photo-card-image photo-card-compact photo-card-disabled" style="background-image: url('/static/images/auc.jpg');">
          <div class="photo-overlay">
            <span class="photo-label"><i class="fas fa-gavel"></i> Auction Photos</span>
            <span class="photo-status">No Photos Available</span>
          </div>
        </div>
        <div class="photo-card-actions">
          <button class="photo-btn photo-btn-text photo-btn-disabled" disabled title="No photos to copy">
            <i class="fas fa-ban"></i> <span class="btn-text">No Link</span>
          </button>
          <button class="photo-btn photo-btn-text photo-btn-disabled" disabled title="Photos not available">
            <i class="fas fa-exclamation-circle"></i> <span class="btn-text">Not Available</span>
          </button>
        </div>
      `;
      photosWrapper.appendChild(auctionCard);
    } else if (isAucAvailable) {
      // API is available but we couldn't get data (fallback)
      auctionCard.innerHTML = `
        <div class="photo-card-image photo-card-compact" style="background-image: url('/static/images/auc.jpg');">
          <div class="photo-overlay">
            <span class="photo-label"><i class="fas fa-gavel"></i> Auction Photos</span>
          </div>
        </div>
        <div class="photo-card-actions">
          <button onclick="copyPhotoLink('${aucUrl}')" class="photo-btn photo-btn-text" title="Copy Link">
            <i class="fas fa-copy"></i> <span class="btn-text">Copy</span>
          </button>
          <a href="${aucUrl}" target="_blank" class="photo-btn photo-btn-text" title="Open Photos">
            <i class="fas fa-images"></i> <span class="btn-text">Open</span>
          </a>
        </div>
      `;
      photosWrapper.appendChild(auctionCard);
    }
    // Don't add auction card if not available at all

    // Received Photos Card
    const receivedCard = document.createElement('div');
    receivedCard.className = 'photo-card';

    if (isPhotoAvailable) {
      receivedCard.innerHTML = `
        <div class="photo-card-image photo-card-compact" style="background-image: url('${firstReceivedPhotoUrl}');">
          <div class="photo-overlay">
            <span class="photo-label"><i class="fas fa-box-open"></i> Received Photos</span>
          </div>
        </div>
        <div class="photo-card-actions">
          <button onclick="copyPhotoLink('${photoUrl}')" class="photo-btn photo-btn-text" title="Copy Link">
            <i class="fas fa-copy"></i> <span class="btn-text">Copy</span>
          </button>
          <a href="${photoUrl}" target="_blank" class="photo-btn photo-btn-text" title="Open Photos">
            <i class="fas fa-images"></i> <span class="btn-text">Open</span>
          </a>
        </div>
      `;
      photosWrapper.appendChild(receivedCard);
    }
    // Don't add received card if not available

    photosContainer.appendChild(photosWrapper);

    // 🔧 CRITICAL FIX: Remove all inline styles that override CSS
    setTimeout(() => {
        const photoImages = photosContainer.querySelectorAll('.photo-card-image, .photo-card-compact');
        photoImages.forEach(img => {
            // Save background image URL
            const bgUrl = img.style.backgroundImage;
            // Remove ALL inline styles
            img.removeAttribute('style');
            // Reapply ONLY background image (CSS will handle the rest)
            if (bgUrl) {
                img.style.backgroundImage = bgUrl;
            }
        });
        console.log('🎨 Inline styles removed, CSS rules applied (modal-functions.js)');
    }, 100);

    console.log('✅ Photo section updated successfully');

  } catch (error) {
    console.error('❌ Error updating photo section:', error);
    photosContainer.innerHTML = `
      <div class="text-red-500 p-4">
        Error loading photos
      </div>
    `;
  }
}

// Function to copy text to clipboard
function copyToClipboard(text) {
  if (!text) {
    console.warn("copyToClipboard called without text");
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        console.log("Text copied to clipboard:", text);
      })
      .catch((err) => {
        console.error("Failed to copy text:", err);
      });
  } else {
    // Fallback for older browsers
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand("copy");
      console.log("Text copied to clipboard (fallback):", text);
    } catch (err) {
      console.error("Failed to copy text (fallback):", err);
    }
    document.body.removeChild(textArea);
  }
}

// ❌ УДАЛЕНО: ShippingRoutes class - старая система анимации кораблей
// Использовалась только в удалённой функции displaySeaRouteOnMap
// Новая система использует ContainerMapManager.addShip() с calculateShipProgress()

// =============================================================================
// EXPORT: Экспорт функций и объектов в глобальную область
// =============================================================================
// ✅ АКТИВНЫЕ ФУНКЦИИ И ОБЪЕКТЫ
window.ContainerMapManager = ContainerMapManager;
window.displayVehicleInfo = displayVehicleInfo;
window.closeVinContainerModal = closeVinContainerModal;
window.searchVIN = searchVIN;
window.updatePhotoSection = updatePhotoSection;
window.loadContainerTracking = loadContainerTracking;
window.loadOrderData = loadOrderData;
window.copyToClipboard = copyToClipboard;
window.copyPhotoLink = copyPhotoLink;
window.updateShipmentProgress = updateShipmentProgress;
window.checkAndHideAuctionDetails = checkAndHideAuctionDetails;
window.getPortCoordinates = getPortCoordinates;
window.PORT_COORDINATES = PORT_COORDINATES;
window.renderShipmentTimeline = renderShipmentTimeline;

// ❌ УДАЛЕНО:
// - window.loadSeaRouteMap (старая система)
// - window.ShippingRoutes (старый класс анимации)

console.log(
  "✅ modal-functions.js loaded - CLEAN VERSION (old systems removed)"
);
console.log("📦 Exported functions:", {
  ContainerMapManager: typeof window.ContainerMapManager,
  displayVehicleInfo: typeof window.displayVehicleInfo,
  closeVinContainerModal: typeof window.closeVinContainerModal,
  searchVIN: typeof window.searchVIN,
  updatePhotoSection: typeof window.updatePhotoSection,
  loadContainerTracking: typeof window.loadContainerTracking,
  loadOrderData: typeof window.loadOrderData,
  copyToClipboard: typeof window.copyToClipboard,
  copyPhotoLink: typeof window.copyPhotoLink,
  updateShipmentProgress: typeof window.updateShipmentProgress,
  checkAndHideAuctionDetails: typeof window.checkAndHideAuctionDetails,
  getPortCoordinates: typeof window.getPortCoordinates,
  PORT_COORDINATES: typeof window.PORT_COORDINATES,
});
