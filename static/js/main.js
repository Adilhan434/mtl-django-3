
document.addEventListener('DOMContentLoaded', function() {
    const tabs = document.querySelectorAll('.tab-button');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-tab');
            tabs.forEach(t => {
                t.classList.remove('border-blue-500', 'text-blue-700');
                t.classList.add('border-transparent', 'text-gray-800');
            });
            tab.classList.add('border-blue-500', 'text-blue-700');
            tab.classList.remove('border-transparent', 'text-gray-800');

            panes.forEach(pane => {
                if (pane.getAttribute('id') === target) {
                    pane.classList.remove('hidden');
                } else {
                    pane.classList.add('hidden');
                }
            });
        });
    });

    const getDeviceType = () => {
        const width = window.innerWidth;
        if (width <= 480) return 'mobile';
        if (width <= 768) return 'tablet';
        if (width <= 1024) return 'smallDesktop';
        if (width <= 1440) return 'mediumDesktop';
        return 'desktop';
    };

    const deviceType = getDeviceType();

    const mapConfigs = {
        mobile: {
            center: [45, -30],
            zoom: 1.5,
            minZoom: 1.5,
            maxZoom: 6,
            zoomControl: true,
            attributionControl: true,
            touchZoom: true,
            dragging: true
        },
        tablet: {
            center: [40, -40],
            zoom: 2.5,
            minZoom: 2,
            maxZoom: 7,
            zoomControl: true,
            attributionControl: false,
            touchZoom: true,
            dragging: true
        },
        smallDesktop: {
            center: [35, -55],
            zoom: 2.8,
            minZoom: 2.5,
            maxZoom: 9,
            zoomControl: false,
            attributionControl: false,
            touchZoom: false,
            dragging: true
        },
        mediumDesktop: {
            center: [25, -60],
            zoom: 2.8,
            minZoom: 2.5,
            maxZoom: 9,
            zoomControl: false,
            attributionControl: false,
            touchZoom: false,
            dragging: true
        },
        desktop: {
            center: [38, -65],
            zoom: 3.5,
            minZoom: 2.5,
            maxZoom: 10,
            zoomControl: false,
            attributionControl: false,
            touchZoom: false,
            dragging: true
        }
    };

    const map = L.map('map', {
        ...mapConfigs[deviceType],
        worldCopyJump: false,
        maxBounds: [[-90, -180], [90, 180]],
        maxBoundsViscosity: 1.0,
        scrollWheelZoom: deviceType === 'mobile' || deviceType === 'tablet' ? false : true
    });

    map.getContainer().addEventListener('wheel', function(e) {
    if (e.ctrlKey) {
        e.preventDefault();
        if (!map.scrollWheelZoom.enabled()) {
            map.scrollWheelZoom.enable();
        }

        const simulatedEvent = new WheelEvent('wheel', {
            deltaY: e.deltaY,
            deltaX: e.deltaX,
            deltaMode: e.deltaMode,
            clientX: e.clientX,
            clientY: e.clientY,
            screenX: e.screenX,
            screenY: e.screenY,
            ctrlKey: true,
            bubbles: true
        });

        map.getContainer().dispatchEvent(simulatedEvent);

        } else {
            if (map.scrollWheelZoom.enabled()) {
                map.scrollWheelZoom.disable();
            }
        }
    }, { passive: false });

    document.getElementById('map').addEventListener('wheel', function(e) {
        if (e.ctrlKey) {
            e.preventDefault();
        }
    }, { passive: false });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

        const shipIcon = L.divIcon({
            className: 'custom-ship-marker',
            html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" width="24px" height="24px"><path d="M0 0h24v24H0z" fill="none"/><path d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z"/></svg>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16]
        });

    function animateShip(shipMarker, routePath) {
        let currentIndex = 0;

        function move() {
            if (currentIndex >= routePath.length - 1) {
                currentIndex = 0;
            }

            const start = routePath[currentIndex];
            const end = routePath[currentIndex + 1];

            const angle = Math.atan2(end[0] - start[0], end[1] - start[1]) * 180 / Math.PI + 90;
            const iconElement = shipMarker.getElement().querySelector('svg');
            if(iconElement) {
               iconElement.style.transform = `rotate(${angle}deg)`;
            }

            shipMarker.setLatLng(start);

            const duration = 10000;
            const startTime = performance.now();

            function animate(currentTime) {
                const elapsedTime = currentTime - startTime;
                const progress = Math.min(elapsedTime / duration, 1);
                const lat = start[0] + (end[0] - start[0]) * progress;
                const lng = start[1] + (end[1] - start[1]) * progress;
                shipMarker.setLatLng([lat, lng]);

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    currentIndex++;
                    move();
                }
            }
            requestAnimationFrame(animate);
        }
        move();
    }

    async function fetchRoutes() {
        try {
            const response = await fetch('https://apiport.mtlworld.net/api/routes');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();

            console.log('API response:', data);

            if (data.success && data.data.routes) {
                displayRoutes(data.data.routes);
            } else {
                console.error('API Error:', data.message);
            }
        } catch (error) {
            console.error('Failed to fetch routes:', error);
        }
    }

    function displayRoutes(routes) {
        const allWaypoints = [];

        routes.forEach(route => {
            if (route.waypoints && route.waypoints.length > 1) {
                const path = route.waypoints.map(wp => [wp.lat, wp.lng]);
                allWaypoints.push({
                    path: path,
                    name: route.name,
                    polyline: L.polyline(path, {
                        color: 'rgba(59, 130, 246, 0.5)',
                        weight: 1.5,
                        dashArray: '5, 10'
                    }).addTo(map)
                });
            }
        });

        const shipCount = Math.min(20, allWaypoints.length);
        const usedRoutes = new Set();

        for (let i = 0; i < shipCount; i++) {
            let randomIndex;
            do {
                randomIndex = Math.floor(Math.random() * allWaypoints.length);
            } while (usedRoutes.has(randomIndex) && usedRoutes.size < allWaypoints.length);

            usedRoutes.add(randomIndex);

            const route = allWaypoints[randomIndex];
            const path = route.path;

            const startIndex = Math.floor(Math.random() * (path.length - 1));

            const shipColors = ['#22c55e', '#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6', '#ec4899'];
            const randomColor = shipColors[Math.floor(Math.random() * shipColors.length)];

            const shipIcon = L.divIcon({
                className: 'custom-ship-marker',
                html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${randomColor}" width="16px" height="16px"><path d="M0 0h24v24H0z" fill="none"/><path d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z"/></svg>`,
                iconSize: [16, 16],
                iconAnchor: [8, 8]
            });

            const shipMarker = L.marker(path[startIndex], {
                icon: shipIcon,
                zIndexOffset: 1000
            }).addTo(map);

            shipMarker.bindPopup(`
                <div class="text-sm">
                    <b>🚢 ${route.name}</b><br>
                    <small>Container Ship</small>
                </div>
            `);

            const randomSpeed = 8000 + Math.random() * 5000;
            animateShipRandomly(shipMarker, path, startIndex, randomSpeed);
        }

        console.log(`Created ${shipCount} ships on ${allWaypoints.length} routes`);
    }

    function animateShipRandomly(shipMarker, path, startIndex, baseSpeed) {
        let currentIndex = startIndex;
        let direction = Math.random() > 0.5 ? 1 : -1;

        function move() {
            if (path.length <= 1) return;

            let nextIndex = currentIndex + direction;

            if (nextIndex >= path.length - 1) {
                direction = -1;
                nextIndex = path.length - 2;
            } else if (nextIndex < 0) {
                direction = 1;
                nextIndex = 1;
            }

            const start = path[currentIndex];
            const end = path[nextIndex];

            const segmentSpeed = baseSpeed * (0.8 + Math.random() * 0.4);

            const iconElement = shipMarker.getElement().querySelector('svg');

            const startTime = performance.now();

            function animate(currentTime) {
                const elapsedTime = currentTime - startTime;
                const progress = Math.min(elapsedTime / segmentSpeed, 1);

                const lat = start[0] + (end[0] - start[0]) * progress;
                const lng = start[1] + (end[1] - start[1]) * progress;

                shipMarker.setLatLng([lat, lng]);

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    currentIndex = nextIndex;

                    const pause = Math.random() * 3000;
                    setTimeout(move, pause);
                }
            }

            requestAnimationFrame(animate);
        }

        move();
    }

    fetchRoutes();
});

document.addEventListener('DOMContentLoaded', function () {
    console.log('DOM loaded, initializing VIN modal...');

    const vinModal = document.getElementById('vin-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const trackVinButton = document.getElementById('track-vin-button');
    const vinInput = document.getElementById('vin-input');

    console.log('Elements:', {vinModal, closeModalBtn, trackVinButton, vinInput});

    const modalLoader = document.getElementById('modal-loader');
    const modalDataContainer = document.getElementById('modal-data-container');
    const modalError = document.getElementById('modal-error');
    const modalErrorMessage = document.getElementById('modal-error-message');

    let modalMap = null;

    const resetModalContent = () => {
        console.log('Очистка и установка лоадеров...');

        const loaderHtml = `
            <div class="flex items-center justify-center p-4 text-gray-500">
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Loading...</span>
            </div>`;

        const loaderText = '...';

        const setText = (id, text = loaderText) => {
            const el = document.getElementById(id);
            if (el) el.innerText = text;
        };

        const setHtml = (id, html = loaderHtml) => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = html;
        };

        setText('modal-vin');
        setText('modal-specs');
        setText('modal-make');
        setText('modal-model');
        setText('modal-year');
        setText('modal-color');
        setText('modal-body-type');
        setText('modal-engine');
        setText('modal-auction');
        setText('modal-delivery');
        setText('modal-buyer-number');
        setText('modal-order-number');
        setText('modal-load-number');
        setText('modal-pickup-location');
        setText('modal-order-status');
        setText('modal-created-at');
        setText('modal-origin-port');
        setText('modal-dest-port');
        setText('modal-container');
        setText('modal-container-ex');
        setText('modal-carrier-ex');
        setText('modal-booking');
        setText('modal-departure');
        setText('modal-cur-status');
        setText('modal-arrival');
        setText('modal-carrier');
        setText('modal-waybill');
        setText('modal-sale');

        setHtml('modal-timeline-container');
        setHtml('modal-photos-received');
        setHtml('container-route-content');
        setHtml('modal-map');

        if (modalMap) {
            modalMap.remove();
            modalMap = null;
        }
    };

    if (!vinModal || !trackVinButton || !vinInput) {
        console.error('Required elements not found:', {
            vinModal: !!vinModal,
            trackVinButton: !!trackVinButton,
            vinInput: !!vinInput
        });
        return;
    }

    const portCoordinates = {
        'new york': [40.7589, -73.9851],
        'mersin': [36.8, 34.6333],
        'savannah': [32.0835, -81.0998],
        'algeciras': [36.1408, -5.4526],
        'dubai': [25.1054, 55.1328],
        'fuzhou': [25.9961, 119.5398],
        'singapore': [1.2952, 103.8642],
        'hamburg': [53.5499, 9.9822],
        'felixstowe': [51.9616, 1.3533],
        'qingdao': [36.0667, 120.3833],
        'shanghai': [31.23, 121.47],
        'kaohsiung': [22.6174, 120.2869],
        'manila': [14.5995, 120.9842],
        'ho chi minh city': [10.7769, 106.7009],
        'jebel ali': [25.0454, 55.076],
        'haifa': [32.8167, 34.9667],
        'ashdod': [31.8, 34.65],
        'jakarta': [-6.1751, 106.865],
        'surabaya': [-7.2575, 112.7521],
        'balboa': [8.9566, -79.552],
        'buenos aires': [-34.6037, -58.3816],
        'santos': [-23.9608, -46.3339],
        'rio de janeiro': [-22.9068, -43.1729],
        'suez canal': [29.9768, 32.5323],
        'port said': [31.265, 32.2965],
        'valencia': [39.4667, -0.375],
        'barcelona': [41.3851, 2.1734],
        'genoa': [44.4056, 8.9463],
        'milan': [45.4642, 9.1901],
        'la spezia': [44.107, 9.824],
        'savona': [44.3073, 8.4879],
        'marseille': [43.2965, 5.3698],
        'fos-sur-mer': [43.4357, 4.9083],
        'le havre': [49.4944, 0.1079],
        'antwerp': [51.2194, 4.4025],
        'rotterdam': [51.9225, 4.4792],
        'bremerhaven': [53.5471, 8.5714],
        'cuxhaven': [53.8687, 8.6946],
        'wilhelmshaven': [53.5243, 8.136],
        'klaipeda': [55.7032, 21.1443],
        'riga': [56.9496, 24.1052],
        'tallinn': [59.437, 24.7535],
        'helsinki': [60.1699, 24.9384],
        'st petersburg': [59.9343, 30.3351],
        'poti': [42.1425, 41.6728],
        'varna': [43.2046, 27.9105],
        'constanta': [44.1793, 28.6198],
        'odessa': [46.4825, 30.7233],
        'chornomorsk': [46.3021, 30.6483],
        'novorossiysk': [44.7214, 37.7686],
        'istanbul': [41.0082, 28.9784],
        'izmir': [38.4192, 27.1287],
        'lebanon': [33.8547, 35.8623],
        'beirut': [33.8938, 35.5018],
        'tripoli': [34.4371, 35.8368],
        'cyprus': [34.9458, 33.1451],
        'limassol': [34.6713, 33.0416],
        'greece': [39.0742, 21.8243],
        'piraeus': [37.9427, 23.6186],
        'thessaloniki': [40.6401, 22.9444],
        'aqaba': [29.5323, 35.0069],
        'jeddah': [21.4858, 39.1925],
        'dammam': [26.4384, 50.1039],
        'kuwait': [29.3759, 47.9774],
        'doha': [25.2854, 51.531],
        'khorfakkan': [25.3341, 56.342],
        'sohar': [24.3444, 56.6961],
        'abu dhabi': [24.4539, 54.3773],
        'mumbai': [19.076, 72.8777],
        'nhava sheva': [18.9667, 72.9333],
        'colombo': [6.9271, 79.8612],
        'chennai': [13.0827, 80.2707],
        'singapore': [1.2833, 103.8333],
        'hong kong': [22.3193, 114.1694],
        'shenzhen': [22.5431, 114.0579],
        'guangzhou': [23.1291, 113.2644],
        'xiamen': [24.4798, 118.0898],
        'ningbo': [29.8785, 121.5435],
        'dalian': [38.914, 121.6147],
        'tianjin': [39.0856, 117.2023],
        'seoul': [37.5665, 126.978],
        'busan': [35.1796, 129.0756],
        'tokyo': [35.6895, 139.6917],
        'osaka': [34.6937, 135.5022],
        'nagoya': [35.1815, 136.9064],
        'shimizu': [35.0211, 138.4414],
        'yokohama': [35.4478, 139.6426],
        'kobe': [34.6908, 135.1956],
        'singapore': [1.2903, 103.8519],
        'port kelang': [3.0039, 101.3916],
        'pasir gudang': [1.4589, 103.8821],
        'laem chabang': [13.1091, 100.9169],
        'bangkok': [13.7563, 100.5018],
        'da nang': [16.0544, 108.2022],
        'haiphong': [20.8449, 106.6881],
        'manila': [14.5995, 120.9842],
        'cebu': [10.3157, 123.8854],
        'melbourne': [-37.8136, 144.9631],
        'sydney': [-33.8688, 151.2093],
        'brisbane': [-27.4698, 153.0251],
        'fremantle': [-32.0569, 115.7431],
        'auckland': [-36.8485, 174.7633],
        'wellington': [-41.2865, 174.7762],
        'lyttelton': [-43.606, 172.716],
        'port chalmers': [-45.811, 170.618],
        'taipei': [25.033, 121.5654],
        'taichung': [24.1478, 120.6729],
        'kaohsiung': [22.6272, 120.3014],
        'hong kong': [22.2855, 114.1577],
        'shenzhen': [22.5424, 114.055],
        'singapore': [1.2903, 103.8519],
        'port kelang': [3.0039, 101.3916],
        'jebel ali': [25.0454, 55.076],
        'jeddah': [21.4858, 39.1925],
        'suez canal': [29.9768, 32.5323],
        'port said': [31.265, 32.2965],
        'rotterdam': [51.9225, 4.4792],
        'felixstowe': [51.9616, 1.3533],
        'antwerp': [51.2194, 4.4025],
        'hamburg': [53.5499, 9.9822],
        'bremerhaven': [53.5471, 8.5714],
        'san pedro': [33.7333, -118.2667],
        'long beach': [33.7667, -118.2],
        'oakland': [37.8044, -122.2712],
        'seattle': [47.6062, -122.3321],
        'vancouver': [49.2827, -123.1207],
        'prince rupert': [54.3167, -130.3167],
        'hong kong': [22.2855, 114.1577],
        'singapore': [1.2903, 103.8519],
        'suez canal': [29.9768, 32.5323],
        'rotterdam': [51.9225, 4.4792],
        'halifax': [44.6488, -63.5752],
        'montreal': [45.5017, -73.5673],
        'new orleans': [29.9546, -90.0751],
        'houston': [29.7604, -95.3698],
        'veracruz': [19.1804, -96.1408],
        'tampico': [22.2925, -97.8576],
        'cartagena': [10.3917, -75.4794],
        'panama': [8.9824, -79.5199],
        'kingston': [17.9712, -76.7901],
        'port of spain': [10.6667, -61.5167],
        'belawan': [3.7749, 98.6836],
        'singapore': [1.2903, 103.8519],
        'hong kong': [22.2855, 114.1577],
        'shanghai': [31.23, 121.47],
        'ningbo': [29.8785, 121.5435],
        'busan': [35.1796, 129.0756],
        'tokyo': [35.6895, 139.6917],
        'sydney': [-33.8688, 151.2093],
        'melbourne': [-37.8136, 144.9631],
        'brisbane': [-27.4698, 153.0251],
        'auckland': [-36.8485, 174.7633],
        'lyttelton': [-43.606, 172.716],
        'port chalmers': [-45.811, 170.618],
        'manzanillo': [19.0567, -104.3169],
        'lazaro cardenas': [17.9583, -102.2031],
        'callao': [-12.0464, -77.0428],
        'santiago': [-33.4489, -70.6693],
        'valparaiso': [-33.0472, -71.6127],
        'san antonio': [-33.5855, -71.6033],
        'lima': [-12.0464, -77.0428],
        'valparaiso': [-33.0472, -71.6127],
        'san antonio': [-33.5855, -71.6033],
        'rio de janeiro': [-22.9068, -43.1729],
        'buenos aires': [-34.6037, -58.3816],
        'montevideo': [-34.9033, -56.188],
        'santos': [-23.9608, -46.3339],
        'suape': [-8.4239, -34.9256],
        'salvador': [-12.9711, -38.5108],
        'fortaleza': [-3.7327, -38.5267],
        'suez canal': [29.9768, 32.5323],
        'port said': [31.265, 32.2965],
        'haifa': [32.8167, 34.9667],
        'ashdod': [31.8, 34.65],
        'amman': [31.9454, 35.9284],
        'aqaba': [29.5323, 35.0069],
        'dammam': [26.4384, 50.1039],
        'dubai': [25.2048, 55.2708],
        'muscat': [23.5859, 58.4059],
        'salalah': [17.0189, 54.0925],
        'hambantota': [6.134, 81.1187],
        'colombo': [6.9271, 79.8612],
        'chennai': [13.0827, 80.2707],
        'port kelang': [3.0039, 101.3916],
        'singapore': [1.2903, 103.8519],
        'bangkok': [13.7563, 100.5018],
        'laem chabang': [13.1091, 100.9169],
        'haiphong': [20.8449, 106.6881],
        'manila': [14.5995, 120.9842],
        'cebu': [10.3157, 123.8854],
        'jakarta': [-6.1751, 106.865],
        'surabaya': [-7.2575, 112.7521],
        'australia': [-25.2744, 133.7751],
        'fremantle': [-32.0569, 115.7431],
        'melbourne': [-37.8136, 144.9631],
        'sydney': [-33.8688, 151.2093],
        'brisbane': [-27.4698, 153.0251],
        'auckland': [-36.8485, 174.7633],
        'wellington': [-41.2865, 174.7762],
        'lyttelton': [-43.606, 172.716],
        'port chalmers': [-45.811, 170.618]
    };

    const findPortCoords = (portName) => {
        if (!portName) return null;
        const key = portName.toLowerCase().split(',')[0].trim();
        return portCoordinates[key] || null;
    };

    const fetchRouteFromAPI = async (originPort, destPort) => {
        try {
            console.log('Fetching specific route from API for:', originPort, '->', destPort);

            const encodedFrom = encodeURIComponent(originPort);
            const encodedTo = encodeURIComponent(destPort);

            const response = await fetch(`https://apiport.mtlworld.net/api/routes?from_port=${encodedFrom}&to_port=${encodedTo}`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('API specific route response:', data);

            if (data.success && data.data && data.data.routes && data.data.routes.length > 0) {
                const route = data.data.routes[0];

                if (route.waypoints && route.waypoints.length > 0) {
                    console.log('Found specific route:', route);
                    return {
                        waypoints: route.waypoints.map(wp => [wp.lat, wp.lng]),
                        routeName: route.name,
                        fromPort: route.from_port,
                        toPort: route.to_port
                    };
                }
            }

            console.log('No specific route found, trying general API...');
            return await fetchFallbackRoute(originPort, destPort);

        } catch (error) {
            console.error('Error fetching specific route from API:', error);
            return await fetchFallbackRoute(originPort, destPort);
        }
    };

    const fetchFallbackRoute = async (originPort, destPort) => {
        try {
            console.log('Trying fallback to general API...');
            const response = await fetch('https://apiport.mtlworld.net/api/routes');

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Fallback API response:', data);

            if (data.success && data.data.routes) {
                const matchingRoute = data.data.routes.find(route =>
                    route.from_port && route.to_port &&
                    route.from_port.toLowerCase().includes(originPort.toLowerCase()) &&
                    route.to_port.toLowerCase().includes(destPort.toLowerCase()) &&
                    route.waypoints && route.waypoints.length > 0
                );

                if (matchingRoute) {
                    console.log('Found matching route in fallback:', matchingRoute);
                    return {
                        waypoints: matchingRoute.waypoints.map(wp => [wp.lat, wp.lng]),
                        routeName: matchingRoute.name,
                        fromPort: matchingRoute.from_port,
                        toPort: matchingRoute.to_port
                    };
                } else {
                    console.log('No matching route found, searching for any route...');
                    const anyRoute = data.data.routes.find(route =>
                        route.waypoints && route.waypoints.length > 0
                    );

                    if (anyRoute) {
                        console.log('Using any available route:', anyRoute);
                        return {
                            waypoints: anyRoute.waypoints.map(wp => [wp.lat, wp.lng]),
                            routeName: anyRoute.name,
                            fromPort: anyRoute.from_port,
                            toPort: anyRoute.to_port
                        };
                    }
                }
            }

            return null;
        } catch (error) {
            console.error('Error in fallback route fetch:', error);
            return null;
        }
    };


    const setupMapEventHandlers = () => {
        modalMap.getContainer().addEventListener('mouseenter', () => {
            if (!modalMap.scrollWheelZoom.enabled()) {
                modalMap.scrollWheelZoom.enable();
            }
        });

        modalMap.getContainer().addEventListener('mouseleave', () => {
            if (modalMap.scrollWheelZoom.enabled()) {
                modalMap.scrollWheelZoom.disable();
            }
        });

        modalMap.getContainer().addEventListener('wheel', (e) => {
            e.stopPropagation();
        });

        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && modalMap) {
                modalMap.scrollWheelZoom.enable();
            }
        });

        document.addEventListener('keyup', (e) => {
            if (!e.ctrlKey && modalMap) {
                modalMap.scrollWheelZoom.disable();
            }
        });
    };

    const displayRouteWithWaypoints = async (originPortName, destPortName, currentProgress = 0, arrivalDate) => {
        console.log('Displaying detailed route for:', originPortName, '->', destPortName);

        if (modalMap) {
            modalMap.remove();
            modalMap = null;
        }

        modalMap = L.map('modal-map', {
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
            maxBounds: [[-90, -180], [90, 180]],
            maxBoundsViscosity: 1.0,
        });

        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
            maxZoom: 18,
            subdomains: 'abcd'
        }).addTo(modalMap);

        // Delay to ensure the modal layout has settled before invalidating size
        setTimeout(function () {
            if (modalMap && modalMap.invalidateSize) {
                modalMap.invalidateSize();
            }
            if (window.ModalManager && typeof window.ModalManager.updateModalOverlayAlignment === 'function') {
                window.ModalManager.updateModalOverlayAlignment();
            }
        }, 120);

        const originCoords = findPortCoords(originPortName);
        const destCoords = findPortCoords(destPortName);

        const routeData = await fetchRouteFromAPI(originPortName, destPortName);
        const waypoints = routeData ? routeData.waypoints : null;
        const routeName = routeData ? routeData.routeName : null;

            if (originCoords && destCoords) {
            const originMarker = L.marker(originCoords, {
                icon: L.divIcon({
                    className: 'custom-port-marker origin-marker',
                    html: '<div class="w-6 h-6 bg-red-500 rounded-full border-3 border-white shadow-lg flex items-center justify-center"><i class="fas fa-anchor text-white text-xs"></i></div>',
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                })
            }).addTo(modalMap).bindPopup(`
                <div class="text-sm">
                    <b>🚢 Origin Port:</b><br>
                    ${originPortName}<br>
                    <small>${originCoords[0].toFixed(4)}°N, ${originCoords[1].toFixed(4)}°E</small>
                </div>
            `);

            const destMarker = L.marker(destCoords, {
                icon: L.divIcon({
                    className: 'custom-port-marker dest-marker',
                    html: '<div class="w-6 h-6 bg-green-500 rounded-full border-3 border-white shadow-lg flex items-center justify-center"><i class="fas fa-flag-checkered text-white text-xs"></i></div>',
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                })
            }).addTo(modalMap).bindPopup(`
                <div class="text-sm">
                    <b>🏁 Destination Port:</b><br>
                    ${destPortName}<br>
                    <small>${destCoords[0].toFixed(4)}°N, ${destCoords[1].toFixed(4)}°E</small>
                </div>
            `);

            let routePath;
            let isRealRoute = false;

            if (waypoints && waypoints.length > 1) {
                routePath = waypoints;
                isRealRoute = true;
                console.log('Using API waypoints for route:', waypoints.length, 'points');
            } else {
                routePath = [originCoords, destCoords];
                console.log('Using direct route between ports');
            }

            let totalLength = 0;
            let segmentLengths = [];
            for (let i = 0; i < routePath.length - 1; i++) {
                const lat1 = routePath[i][0];
                const lon1 = routePath[i][1];
                const lat2 = routePath[i + 1][0];
                const lon2 = routePath[i + 1][1];

                const R = 6371;
                const dLat = (lat2 - lat1) * Math.PI / 180;
                const dLon = (lon2 - lon1) * Math.PI / 180;
                const a =
                    Math.sin(dLat/2) * Math.sin(dLat/2) +
                    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                    Math.sin(dLon/2) * Math.sin(dLon/2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                const segmentDistance = R * c;

                segmentLengths.push(segmentDistance);
                totalLength += segmentDistance;
            }

            const targetDistance = totalLength * currentProgress;

            let accumulatedDistance = 0;
            let currentSegmentIndex = 0;
            let segmentStartProgress = 0;

            for (let i = 0; i < segmentLengths.length; i++) {
                if (accumulatedDistance + segmentLengths[i] > targetDistance) {
                    currentSegmentIndex = i;
                    break;
                }
                accumulatedDistance += segmentLengths[i];
                segmentStartProgress = accumulatedDistance / totalLength;
            }

            const segmentStartPoint = routePath[currentSegmentIndex];
            const segmentEndPoint = routePath[currentSegmentIndex + 1];
            const segmentLength = segmentLengths[currentSegmentIndex];

            const distanceInSegment = targetDistance - accumulatedDistance;

            const segmentProgress = distanceInSegment / segmentLength;

            const currentLat = segmentStartPoint[0] + (segmentEndPoint[0] - segmentStartPoint[0]) * segmentProgress;
            const currentLng = segmentStartPoint[1] + (segmentEndPoint[1] - segmentStartPoint[1]) * segmentProgress;
            const currentPosition = [currentLat, currentLng];

            const shipIcon = L.divIcon({
                className: 'custom-ship-marker',
                html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" width="24px" height="24px"><path d="M0 0h24v24H0z" fill="none"/><path d="M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z"/></svg>`,
                iconSize: [32, 32],
                iconAnchor: [16, 16]
            });

            const shipMarker = L.marker(currentPosition, { icon: shipIcon, zIndexOffset: 1000 }).addTo(modalMap);
            shipMarker.bindPopup(`
                <div class="text-sm">
                    <b>🚢 Current Position</b><br>
                    <small>Progress: ${(currentProgress * 100).toFixed(1)}%</small><br>
                    <small>Estimated arrival: ${arrivalDate.toLocaleDateString()}</small>
                </div>
            `);

            const routeLine = L.polyline(routePath, {
                color: isRealRoute ? '#3b82f6' : '#9ca3af',
                weight: isRealRoute ? 4 : 3,
                opacity: 0.8,
                dashArray: isRealRoute ? null : '10, 10',
                lineJoin: 'round'
            }).addTo(modalMap);

            // Waypoints
            /*
            if (isRealRoute && waypoints.length > 2) {
                waypoints.forEach((point, index) => {
                    if (index > 0 && index < waypoints.length - 1) {
                        L.marker(point, {
                            icon: L.divIcon({
                                className: 'waypoint-marker',
                                html: `<div class="w-4 h-4 bg-blue-300 rounded-full border-2 border-white shadow-md">
                                      <div class="w-2 h-2 bg-blue-600 rounded-full mx-auto mt-1"></div>
                                      </div>`,
                                iconSize: [16, 16],
                                iconAnchor: [8, 8]
                            })
                        }).addTo(modalMap).bindPopup(`
                            <div class="text-xs">
                                <b>📍 Waypoint ${index}</b><br>
                                ${point[0].toFixed(4)}°N, ${point[1].toFixed(4)}°E<br>
                                <small>Navigation point</small>
                            </div>
                        `);
                    }
                });
            }
            */

            const remainingPath = [currentPosition, ...routePath.slice(currentSegmentIndex + 1)];

            const remainingTime = arrivalDate - new Date();

            if (remainingTime > 0) {
                animateShipFromCurrentPosition(shipMarker, remainingPath, remainingTime);
            } else {
                shipMarker.setLatLng(routePath[routePath.length - 1]);
                shipMarker.setIcon(L.divIcon({
                    className: 'custom-ship-marker arrived',
                    html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#22c55e" width="24px" height="24px"><path d="M0 0h24v24H0z" fill="none"/><path d="M20 12c0-1.1-.9-2-2-2V7c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v3c-1.1 0-2 .9-2 2v5h1.33L6 19h1l.67-2h8.67l.66 2h1l.67-2H20v-5zm-4-2h-3V7h3v3zM8 7h3v3H8V7zm-2 5h12v3H6v-3z"/></svg>`,
                    iconSize: [32, 32],
                    iconAnchor: [16, 16]
                }));
            }

            const bounds = L.latLngBounds(routePath);
            modalMap.fitBounds(bounds, { padding: [50, 50] });
            // After fitting bounds, ensure the map size updates and overlay alignment adjusts
            setTimeout(function () {
                if (modalMap && modalMap.invalidateSize) {
                    modalMap.invalidateSize();
                }
                if (window.ModalManager && typeof window.ModalManager.updateModalOverlayAlignment === 'function') {
                    window.ModalManager.updateModalOverlayAlignment();
                }
            }, 120);

            const routeInfo = L.control({ position: 'bottomleft' });
            routeInfo.onAdd = function(map) {
                const div = L.DomUtil.create('div', 'route-info');
                let infoHTML = `
                    <div class="bg-white p-3 rounded shadow-md text-xs">
                        <b>Route Info:</b><br>
                        📏 Distance: ${calculateDistance(routePath).toFixed(0)} km<br>
                        ⚓ Progress: ${(segmentProgress * 100).toFixed(2)}%<br>
                `;

                if (isRealRoute) {
                    infoHTML += `
                        🗺️ ${routeName || 'Real navigation route'}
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
            L.marker(originCoords).addTo(modalMap)
                .bindPopup(`<b>Origin Port:</b><br>${originPortName}`);

        } else if (destCoords) {
            modalMap.setView(destCoords, 6);
            L.marker(destCoords).addTo(modalMap)
                .bindPopup(`<b>Destination Port:</b><br>${destPortName}`);

        } else {
            modalMap.setView([20, 0], 2);
        }

        L.control.zoom({
            position: 'topright'
        }).addTo(modalMap);

        addResetZoomButton();

        setupMapEventHandlers();
    };

    const animateShipFromCurrentPosition = (shipMarker, remainingPath, remainingTimeMs) => {
        if (!remainingPath || remainingPath.length < 2) return;

        let currentIndex = 0;
        const totalAnimationTime = remainingTimeMs;
        const startTime = performance.now();

        function move() {
            if (currentIndex >= remainingPath.length - 1) return;

            const start = remainingPath[currentIndex];
            const end = remainingPath[currentIndex + 1];

            const lat1 = start[0];
            const lon1 = start[1];
            const lat2 = end[0];
            const lon2 = end[1];

            const R = 6371;
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLon = (lon2 - lon1) * Math.PI / 180;
            const a =
                Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            const segmentDistance = R * c;

            let totalRemainingDistance = 0;
            for (let i = currentIndex; i < remainingPath.length - 1; i++) {
                const p1 = remainingPath[i];
                const p2 = remainingPath[i + 1];
                const R = 6371;
                const dLat = (p2[0] - p1[0]) * Math.PI / 180;
                const dLon = (p2[1] - p1[1]) * Math.PI / 180;
                const a =
                    Math.sin(dLat/2) * Math.sin(dLat/2) +
                    Math.cos(p1[0] * Math.PI / 180) * Math.cos(p2[0] * Math.PI / 180) *
                    Math.sin(dLon/2) * Math.sin(dLon/2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                totalRemainingDistance += R * c;
            }

            const segmentTime = (segmentDistance / totalRemainingDistance) * totalAnimationTime;

            const iconElement = shipMarker.getElement ? shipMarker.getElement() : null;
            if (iconElement && iconElement.querySelector) {
                const svgElement = iconElement.querySelector('svg');
                if (svgElement) {
                    const angle = Math.atan2(end[0] - start[0], end[1] - start[1]) * 180 / Math.PI + 90;
                    svgElement.style.transform = `rotate(${angle}deg)`;
                }
            }

            const segmentStartTime = performance.now();

            function animateSegment(currentTime) {
                const elapsedSegmentTime = currentTime - segmentStartTime;
                const progress = Math.min(elapsedSegmentTime / segmentTime, 1);

                const lat = start[0] + (end[0] - start[0]) * progress;
                const lng = start[1] + (end[1] - start[1]) * progress;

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
    };

    const calculateDistance = (path) => {
        let totalDistance = 0;
        for (let i = 0; i < path.length - 1; i++) {
            const lat1 = path[i][0];
            const lon1 = path[i][1];
            const lat2 = path[i + 1][0];
            const lon2 = path[i + 1][1];

            const R = 6371; // Earth's radius in km
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLon = (lon2 - lon1) * Math.PI / 180;
            const a =
                Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            totalDistance += R * c;
        }
        return totalDistance;
    };

    const addResetZoomButton = () => {
        const resetControl = L.Control.extend({
            options: { position: 'topright' },
            onAdd: function(map) {
                const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                const button = L.DomUtil.create('a', 'leaflet-control-zoom-out', container);
                button.innerHTML = '↺';
                button.href = '#';
                button.title = 'Reset view';
                button.style.cssText = 'font-size:18px;line-height:26px;width:26px;height:26px;text-align:center;background:white;border:2px solid rgba(0,0,0,0.2);border-radius:4px;cursor:pointer;';

                L.DomEvent.on(button, 'click', function(e) {
                    L.DomEvent.stopPropagation(e);
                    L.DomEvent.preventDefault(e);
                    resetMapView();
                });

                return container;
            }
        });

        modalMap.addControl(new resetControl());
    };

    const resetMapView = () => {
        const originPort = document.getElementById('modal-origin-port').textContent;
        const destPort = document.getElementById('modal-dest-port').textContent;

        const originCoords = findPortCoords(originPort);
        const destCoords = findPortCoords(destPort);

        if (originCoords && destCoords) {
            const bounds = L.latLngBounds([originCoords, destCoords]);
            modalMap.fitBounds(bounds, { padding: [50, 50] });
        }
    };

    const openModal = () => {
        console.log('Opening modal...');
        vinModal.classList.remove('hidden');
        if (window.ModalManager && typeof window.ModalManager.open === 'function') {
            window.ModalManager.open();
        } else {
            document.body.style.overflow = 'hidden';
            document.body.classList.add('modal-open'); // legacy: also add to body
            document.documentElement.classList.add('modal-open'); // Add to <html> for zoom rule
        }
        modalLoader.style.display = 'flex';
        modalDataContainer.classList.add('hidden');
        modalError.classList.add('hidden');
    };

    const closeModal = () => {
        console.log('Closing modal...');
        vinModal.classList.add('hidden');
        if (window.ModalManager && typeof window.ModalManager.close === 'function') {
            window.ModalManager.close();
        } else {
            document.body.style.overflow = '';
            document.body.classList.remove('modal-open'); // legacy: also remove from body
            document.documentElement.classList.remove('modal-open'); // Remove from <html> to clear zoom
        }
        if (modalMap) {
            modalMap.remove();
            modalMap = null;
        }
    };

    const displayRouteOnModalMap = (originPortName, destPortName) => {
        console.log('Displaying map for:', originPortName, '->', destPortName);
        if (modalMap) {
            modalMap.remove();
        }

        modalMap = L.map('modal-map', {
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
            maxBounds: [[-90, -180], [90, 180]],
            maxBoundsViscosity: 1.0,
        });

        L.control.zoom({
            position: 'topright'
        }).addTo(modalMap);

        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; CARTO',
            maxZoom: 18
        }).addTo(modalMap);

        const originCoords = findPortCoords(originPortName);
        const destCoords = findPortCoords(destPortName);

        if (originCoords && destCoords) {
            const bounds = L.latLngBounds([originCoords, destCoords]);
            modalMap.fitBounds(bounds, { padding: [50, 50] });

            // Добавляем маркеры с popup
            L.marker(originCoords, {
                icon: L.divIcon({
                    className: 'custom-port-marker origin-marker',
                    html: '<div class="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-lg"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                })
            }).addTo(modalMap).bindPopup(`<b>Origin:</b> ${originPortName}`);

            L.marker(destCoords, {
                icon: L.divIcon({
                    className: 'custom-port-marker dest-marker',
                    html: '<div class="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                })
            }).addTo(modalMap).bindPopup(`<b>Destination:</b> ${destPortName}`);

            L.polyline([originCoords, destCoords], {
                color: '#3b82f6',
                weight: 3,
                opacity: 0.7,
                dashArray: '5, 5'
            }).addTo(modalMap);

        } else if (originCoords) {
            modalMap.setView(originCoords, 6);
            L.marker(originCoords, {
                icon: L.divIcon({
                    className: 'custom-port-marker origin-marker',
                    html: '<div class="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-lg"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                })
            }).addTo(modalMap).bindPopup(`<b>Origin:</b> ${originPortName}`);
        } else if (destCoords) {
            modalMap.setView(destCoords, 6);
            L.marker(destCoords, {
                icon: L.divIcon({
                    className: 'custom-port-marker dest-marker',
                    html: '<div class="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-lg"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                })
            }).addTo(modalMap).bindPopup(`<b>Destination:</b> ${destPortName}`);
        } else {
            modalMap.setView([20, 0], 2);
        }

        modalMap.on('wheel', function(e) {
            e.originalEvent.stopPropagation();
        });

        let isScrollZoomEnabled = true;

        modalMap.getContainer().addEventListener('wheel', function(e) {
            if (e.ctrlKey) {
                if (!modalMap.scrollWheelZoom.enabled()) {
                    modalMap.scrollWheelZoom.enable();
                }
                e.stopPropagation();
            } else {
                if (modalMap.scrollWheelZoom.enabled()) {
                    modalMap.scrollWheelZoom.disable();
                }
            }
        });
    };

    // Function to update vehicle specs in Shipment Details header
    const updateVehicleSpecs = (vehicle) => {
        const modalSpecs = document.getElementById('modal-specs');
        if (modalSpecs && vehicle) {
            const upper = (v) => (typeof v === "string" ? v.toUpperCase() : v);
            const year = vehicle.year || "";
            const make = vehicle.make ? upper(vehicle.make) : "";
            const model = vehicle.model ? upper(vehicle.model) : "";
            
            const specsText = [year, make, model].filter(Boolean).join(" ");
            modalSpecs.textContent = specsText;
            console.log('✅ Vehicle specs updated in header:', specsText);
        }
    };

    const populateModal = (data) => {
        console.log('Populating modal with data:', data);
        
        // 🎯 PRE-CALCULATE LAYOUT before showing modal content
        if (typeof checkAndHideAuctionDetails === 'function') {
            // Set data first, then determine layout
            const tempSetText = (id, text) => {
                const el = document.getElementById(id);
                if (el) el.innerText = text || 'N/A';
            };
            
            // Temporarily set auction data to allow layout calculation
            const orderData = data?.order_data;
            if (orderData) {
                tempSetText('modal-buyer-number', orderData.buyer_number);
                tempSetText('modal-order-number', orderData.order_number);
                tempSetText('modal-load-number', orderData.load_number);
                tempSetText('modal-pickup-location', orderData.pickup_location);
                tempSetText('modal-purchase-date', orderData.purchase_date);
                tempSetText('modal-delivery', orderData.delivery_branch);
                tempSetText('modal-order-status', orderData.status);
            }
            
            // Now determine layout BEFORE showing modal
            checkAndHideAuctionDetails();
        }
        
        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.innerText = text || 'N/A';
        };

        const vinValue = vinInput.value.trim().toUpperCase();
        setText('modal-vin', vinValue);

        const { vehicle_information: vehicle, shipping, order_status, photos, auction = {},
            parkingDetails = {},
            shipment = {} } = data;

        // Additional debugging: print order_status stages (if present) and their values
        try {
            console.log('populateModal -> order_status:', order_status);
            if (order_status && order_status.stages) {
                console.log('populateModal -> order_status.stages:', JSON.stringify(order_status.stages, null, 2));
            }
        } catch (e) {
            console.warn('Could not log order_status stages', e);
        }

        // Expose last API data globally so renderShipmentTimeline can use order_status dates
        try {
            window.latestOrderStatus = order_status || {};
            window.latestShipment = shipping || shipment || {};
            window.latestVehicle = vehicle || {};
            console.log('🔁 Globals set for timeline:', {
                latestOrderStatus: !!window.latestOrderStatus,
                latestShipment: !!window.latestShipment,
                latestVehicle: !!window.latestVehicle,
            });
        } catch (e) {
            console.warn('Could not set global timeline variables', e);
        }

        if (vehicle) {
            // Update vehicle specs in header (Year Make Model)
            if (typeof updateVehicleSpecs === 'function') {
                updateVehicleSpecs(vehicle);
            }
            
            // Only update Color, Body Type, Engine in Vehicle Information section
            setText('modal-color', vehicle.color || 'N/A');
            setText('modal-body-type', vehicle.body_type || 'N/A');
            setText('modal-engine', vehicle.engine || 'N/A');
        }

        if (shipping) {
            setText('modal-origin-port', shipping.origin_port || 'N/A');
            setText('modal-dest-port', shipping.destination_port || 'N/A');
            setText('modal-container', shipping.container || 'N/A');
            setText('modal-container-ex', shipping.container || 'N/A');
            setText('modal-carrier-ex', shipping.carrier || 'N/A');
            setText('modal-booking', shipping.booking || 'N/A');
            setText('modal-departure', shipping.departure || 'N/A');
            setText('modal-cur-status', order_status?.current_status || 'N/A');
            setText('modal-arrival', shipping.arrival || 'N/A');
            setText('modal-carrier', shipping.carrier || 'N/A');
            setText('modal-waybill', shipping.waybill || 'N/A');
            setText('modal-sale', shipping.sale_origin || 'N/A');
            const departureDate = new Date(shipping.departure || 'N/A');
            const arrivalDate = new Date(shipping.arrival || 'N/A');
            const today = new Date();
            const totalJourneyTime = arrivalDate - departureDate;
            const totalDays = totalJourneyTime / (1000 * 60 * 60 * 24);

            let elapsedTime = Math.max(0, today - departureDate);
            elapsedTime = Math.min(elapsedTime, totalJourneyTime);
            const elapsedDays = elapsedTime / (1000 * 60 * 60 * 24);

            const progress = totalJourneyTime > 0 ? elapsedTime / totalJourneyTime : 0;

            console.log(`Departure: ${departureDate}`);
            console.log(`Arrival: ${arrivalDate}`);
            console.log(`Today: ${today}`);
            console.log(`Total travel time: ${totalDays} days`);
            console.log(`Time has passed: ${elapsedDays} days`);
            console.log(`Progress: ${(progress * 100).toFixed(2)}%`);

            shipping.currentProgress = progress;
            shipping.departureDate = departureDate;
            shipping.arrivalDate = arrivalDate;
        }

        const _deprecatedRenderTimeline = () => {
            console.log('Deprecated renderTimeline is no-op.');
            return; // early exit to avoid conflicts
            const timelineContainer = document.getElementById('modal-timeline-container');
            if (!timelineContainer) return;

            const currentStatusS = order_status?.current_status || 'N/A';
            console.log("Current status: ", currentStatusS)
            let stages = [];

            const aucUrlN = `https://auctionpics.mtlworld.win/api/photos/${vinValue}`;

            const getAuctionPhotosDataNew = async (url) => {
                try {
                    const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
                    const response = await fetch(proxyUrl);

                    if (response.ok) {
                        const data = await response.json();
                        return data;
                    }
                    return null;
                } catch (error) {
                    console.log('Could not get auction photo data:', error);
                    return null;
                }
            };

            getAuctionPhotosDataNew(aucUrlN)
              .then(data => {

                  function formatDateNew(dateString) {
                    const date = new Date(dateString);
                    if (dateString !== 'N/A' && dateString) {
                        return `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getFullYear().toString().slice(-2)}`;
                    }
                    else {
                        return 'N/A'
                    }
                  }

                  const upload_datetime = formatDateNew(data?.upload_datetime ?? 'N/A');
                  if (currentStatusS.toLowerCase() === 'auction') {
                    stages = [
                        {
                            key: 'auction',
                            name: 'Auction',

                            icon: 'fas fa-gavel',
                            date: upload_datetime,
                            i: 1
                        },
                        {
                            key: 'received',
                            name: 'Received',

                            icon: 'fas fa-warehouse',
                            date: order_status?.stages.received.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'loaded',
                            name: 'Loaded',

                            icon: 'fas fa-box-open',
                            date: order_status?.stages.loaded.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'in_transit',
                            name: 'In Transit',

                            icon: 'fas fa-shipping-fast',
                            date: order_status?.stages.in_transit.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'arrive',
                            name: 'Arrived',

                            icon: 'fas fa-flag-checkered',
                            date: order_status?.stages.arrive.date ?? 'N/A',
                            i: 1
                        }
                    ];
                }

                if (currentStatusS.toLowerCase() === 'received') {
                    stages = [
                        {
                            key: 'auction',
                            name: 'Auction',

                            icon: 'fas fa-gavel',
                            date: upload_datetime,
                            i: 0
                        },
                        {
                            key: 'received',
                            name: 'Received',

                            icon: 'fas fa-warehouse',
                            date: order_status?.stages.received.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'loaded',
                            name: 'Loaded',

                            icon: 'fas fa-box-open',
                            date: order_status?.stages.loaded.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'in_transit',
                            name: 'In Transit',

                            icon: 'fas fa-shipping-fast',
                            date: order_status?.stages.in_transit.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'arrive',
                            name: 'Arrived',

                            icon: 'fas fa-flag-checkered',
                            date: order_status?.stages.arrive.date ?? 'N/A',
                            i: 1
                        }
                    ];
                }

                if (currentStatusS.toLowerCase() === 'loaded') {
                    stages = [
                        {
                            key: 'auction',
                            name: 'Auction',

                            icon: 'fas fa-gavel',
                            date: upload_datetime,
                            i: 0
                        },
                        {
                            key: 'received',
                            name: 'Received',

                            icon: 'fas fa-warehouse',
                            date: order_status?.stages.received.date ?? 'N/A',
                            i: 0
                        },
                        {
                            key: 'loaded',
                            name: 'Loaded',

                            icon: 'fas fa-box-open',
                            date: order_status?.stages.loaded.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'in_transit',
                            name: 'In Transit',

                            icon: 'fas fa-shipping-fast',
                            date: order_status?.stages.in_transit.date ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'arrive',
                            name: 'Arrived',

                            icon: 'fas fa-flag-checkered',
                            date: order_status?.stages.arrive.date ?? 'N/A',
                            i: 1
                        }
                    ];
                }

                if (currentStatusS.toLowerCase() === 'intransit') {
                    stages = [
                        {
                            key: 'auction',
                            name: 'Auction',

                            icon: 'fas fa-gavel',
                            date: upload_datetime,
                            i: 0
                        },
                        {
                            key: 'received',
                            name: 'Received',

                            icon: 'fas fa-warehouse',
                            date: order_status?.stages.received.date ?? 'N/A',
                            i: 0
                        },
                        {
                            key: 'loaded',
                            name: 'Loaded',

                            icon: 'fas fa-box-open',
                            date: order_status?.stages.loaded.date ?? 'N/A',
                            i: 0
                        },
                        {
                            key: 'in_transit',
                            name: 'In Transit',

                            icon: 'fas fa-shipping-fast',
                            date: new Date().toLocaleDateString() ?? 'N/A',
                            i: 1
                        },
                        {
                            key: 'arrive',
                            name: 'Arrived',

                            icon: 'fas fa-flag-checkered',
                            date: order_status?.stages.arrive.date ?? 'N/A',
                            i: 1
                        }
                    ];
                }

                if (currentStatusS.toLowerCase() === 'arrived') {
                    stages = [
                        {
                            key: 'auction',
                            name: 'Auction',

                            icon: 'fas fa-gavel',
                            date: upload_datetime,
                            i: 0
                        },
                        {
                            key: 'received',
                            name: 'Received',

                            icon: 'fas fa-warehouse',
                            date: order_status?.stages.received.date ?? 'N/A',
                            i: 0
                        },
                        {
                            key: 'loaded',
                            name: 'Loaded',

                            icon: 'fas fa-box-open',
                            date: order_status?.stages.loaded.date ?? 'N/A',
                            i: 0
                        },
                        {
                            key: 'in_transit',
                            name: 'In Transit',

                            icon: 'fas fa-shipping-fast',
                            date: order_status?.stages.in_transit.date ?? 'N/A',
                            i: 0
                        },
                        {
                            key: 'arrive',
                            name: 'Arrived',

                            icon: 'fas fa-flag-checkered',
                            date: order_status?.stages.arrive.date ?? 'N/A',
                            i: 1
                        }
                    ];
                }

                let activeIndex = -1;
                let lastCompletedIndex = -1;

                for (let i = 0; i < stages.length; i++) {
                    if (stages[i].i === 1) {
                        activeIndex = i;
                        break;
                    }
                }

                if (activeIndex === -1 && stages.every(stage => stage.date !== 'N/A' && stage.date)) {
                    activeIndex = stages.length - 1;
                }

                let timelineHTML = '<div class="flex items-start w-full">';

                stages.forEach((stage, index) => {
                    const isActive = index === activeIndex;
                    const isCompleted = activeIndex !== -1 ? index < activeIndex : false;
                    const isFuture = index > activeIndex;

                    let nodeColor = 'bg-gray-300';
                    let textColor = 'text-gray-500';
                    let iconColor = 'text-gray-500';
                    let pulseClass = '';
                    let connectorColor = 'bg-gray-300';

                    if (isActive) {
                        nodeColor = 'bg-blue-500';
                        textColor = 'text-blue-600 font-bold';
                        iconColor = 'text-white';
                        pulseClass = 'animate-pulse';
                    } else if (isCompleted) {
                        nodeColor = 'bg-green-500';
                        textColor = 'text-green-700';
                        iconColor = 'text-white';
                        connectorColor = 'bg-green-500';
                    }

                    timelineHTML += `
                        <div class="flex flex-col items-center flex-1 relative">
                            <div class="w-12 h-12 rounded-full ${nodeColor} ${pulseClass} flex items-center justify-center z-10">
                                <i class="${stage.icon} ${iconColor} text-lg"></i>
                            </div>
                            <div class="text-center mt-2">
                                <p class="text-sm font-medium ${textColor}">${stage.name}</p>
                                <p class="text-xs text-gray-500 mt-1">
                                    ${stage.date}
                                </p>
                            </div>
                        </div>
                    `;

                    if (index < stages.length - 1) {
                        timelineHTML += `
                            <div class="flex-auto flex items-center" style="margin-top: 24px;">
                               <div class="h-1 w-full ${connectorColor}"></div>
                            </div>
                        `;
                    }
                });

                timelineHTML += '</div>';
                if (typeof window.renderShipmentTimeline === 'function') {
                    console.log('MAIN.JS: Skipping legacy timeline innerHTML; modal renderer will handle it.');
                } else {
                    if (typeof window.renderShipmentTimeline !== 'function') timelineContainer.innerHTML = timelineHTML; else console.log('MAIN: Skipping legacy timeline write; using modal renderer');
                }
              })
              .catch(err => console.error("Auc Data Error: ", err));

        };

        // ❌ УДАЛЕНО: renderTimeline() - старая версия с неправильной логикой
        // renderTimeline();
        
        // ✅ Вызываем ТОЛЬКО правильную версию timeline из modal-functions.js
        console.log('\n🎬🎬🎬 MAIN.JS: About to call renderShipmentTimeline 🎬🎬🎬');
        const currentStatusS = order_status?.current_status || 'N/A';
        console.log('📊 Current status for timeline:', currentStatusS);
        console.log('📊 Timestamp:', new Date().toISOString());
        console.log('📦 Timeline container before call:');
        const timelineContainerBefore = document.getElementById('modal-timeline-container');
        console.log('  HTML length:', timelineContainerBefore?.innerHTML.length);
        console.log('  HTML preview:', timelineContainerBefore?.innerHTML.substring(0, 150));
        
        const callTimeline = (status) => {
            try {
                if (typeof window.renderShipmentTimeline === 'function') {
                    window.renderShipmentTimeline(status);
                    console.log('🎬 MAIN.JS: renderShipmentTimeline call completed');
                    return true;
                }
            } catch (e) {
                console.error('Error calling renderShipmentTimeline', e);
            }
            return false;
        };

        if (!callTimeline(currentStatusS)) {
            console.warn('⚠️ renderShipmentTimeline not available yet, waiting up to 2s to retry...');
            const maxWait = 2000;
            let waited = 0;
            const intervalId = setInterval(() => {
                if (callTimeline(currentStatusS)) {
                    clearInterval(intervalId);
                    return;
                }
                waited += 50;
                if (waited >= maxWait) {
                    console.error('renderShipmentTimeline did not become available after', maxWait, 'ms');
                    clearInterval(intervalId);
                }
            }, 50);
        }

        setTimeout(() => {
            if (shipping) {
                displayRouteWithWaypoints(shipping.origin_port, shipping.destination_port, shipping.currentProgress, shipping.arrivalDate);
            }
        }, 100);

        if (order_status && order_status.stages) {
            // If the modern modal renderer is available, prefer it and skip the legacy timeline build
            if (typeof window.renderShipmentTimeline === 'function') {
                try {
                    window.renderShipmentTimeline(order_status.current_status || '');
                } catch (e) {
                    console.warn('Could not invoke renderShipmentTimeline', e);
                }
            } else {
            const stages = order_status.stages;
            const stageOrder = ['auction', 'received', 'loaded', 'in_transit', 'arrive'];
            const stageDetails = {
                auction: { name: 'Auction', icon: 'fas fa-gavel', color: 'bg-blue-500' },
                received: { name: 'Received', icon: 'fas fa-warehouse', color: 'bg-blue-500' },
                loaded: { name: 'Loaded', icon: 'fas fa-box-open', color: 'bg-blue-500' },
                in_transit: { name: 'Transit', icon: 'fas fa-shipping-fast', color: 'bg-blue-500' },
                arrive: { name: 'Arrived', icon: 'fas fa-flag-checkered', color: 'bg-green-500' }
            };

            stageOrder.forEach((key, index) => {
                const stageData = stages[key];
                const details = stageDetails[key];
                const isCompleted = !!stageData?.date;
                const isActive = order_status.current_status &&
                                key.replace('_', ' ').toLowerCase() === order_status.current_status.toLowerCase();

                let statusClass = 'bg-gray-300 text-gray-500';
                let iconClass = 'text-gray-400';

                if (isActive) {
                    statusClass = 'bg-blue-500 text-white animate-pulse';
                    iconClass = 'text-white';
                } else if (isCompleted) {
                    statusClass = 'bg-green-500 text-white';
                    iconClass = 'text-white';
                }

                const timelineItem = document.createElement('div');
                timelineItem.className = 'flex flex-col items-center relative z-10';
                timelineItem.innerHTML = `
                    <div class="w-12 h-12 rounded-full ${statusClass} flex items-center justify-center mb-2 transition-all duration-300">
                        <i class="${details.icon} ${iconClass}"></i>
                    </div>
                    <div class="text-center">
                        <div class="text-sm font-medium ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-500'}">${details.name}</div>
                        <div class="text-xs text-gray-500 mt-1">${stageData?.date || 'Pending'}</div>
                    </div>
                `;

                if (index < stageOrder.length - 1) {
                    const connector = document.createElement('div');
                    connector.className = `absolute top-6 left-12 w-16 h-0.5 ${isCompleted ? 'bg-green-500' : 'bg-gray-300'}`;
                    connector.style.transform = 'translateX(100%)';
                    timelineItem.appendChild(connector);
                }
            });
        }

        const createPhotoGallery = async (containerId) => {
        let photoUrl = '';
        let aucUrl = '';
        let vin = vinValue;

        if (shipping.origin_port.toLowerCase().includes('new york') || shipping.origin_port.toLowerCase().includes('ny')) {
            photoUrl = `https://valetapp.pro/v/${vin}`;
            aucUrl = `https://auctionpics.mtlworld.win/api/photos/${vin}`;
            console.log('Using New York photo URL:', photoUrl, aucUrl);
        } else {
            photoUrl = `https://media.mtlworld.win/v/${vin}`;
            aucUrl = `https://auctionpics.mtlworld.win/api/photos/${vin}`;
            console.log('Using other port photo URL:', photoUrl, aucUrl);
        }

        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = '';

        const createAuctionGalleryPage = (photoData) => {
        const fullPhotoUrls = photoData.photos.map(photo =>
            `https://auctionpics.mtlworld.win${photo}`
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

        const blob = new Blob([html], { type: 'text/html' });
        return URL.createObjectURL(blob);
    };

        const checkUrlAvailability = async (url) => {
            try {
                const response = await fetch(url, { mode: 'no-cors' });
                return true;
            } catch (error) {
                console.log(`URL is not available: ${url}`, error);
                return false;
            }
        };

        const getAuctionPhotosData = async (url) => {
            try {
                const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
                const response = await fetch(proxyUrl);

                if (response.ok) {
                    const data = await response.json();
                    return data;
                }
                return null;
            } catch (error) {
                console.log('Could not get auction photo data:', error);
                return null;
            }
        };

        try {
            const [isAucAvailable, isPhotoAvailable, auctionData] = await Promise.all([
                checkUrlAvailability(aucUrl),
                checkUrlAvailability(photoUrl),
                getAuctionPhotosData(aucUrl)
            ]);

            if (isAucAvailable && auctionData) {
                const galleryPageUrl = createAuctionGalleryPage(auctionData);
                console.log("Data: ", auctionData);
                const setText = (id, text) => {
                        const el = document.getElementById(id);
                        if (el) el.innerText = text || 'N/A';
                    };
                    setText('modal-auction', auctionData.auction || 'N/A');
                    setText('modal-delivery', auctionData.location_to || 'N/A');

                container.innerHTML += `
                    <a href="${galleryPageUrl}" target="_blank" style="background: url('/static/images/auc.jpg') no-repeat; background-position: center; background-size: cover" class="image-link-car">
                        Auction photos
                    </a>
                `;
            } else if (isAucAvailable) {
                container.innerHTML += `
                    <a href="${aucUrl}" target="_blank" style="background: url('/static/images/auc.jpg') no-repeat; background-position: center; background-size: cover" class="image-link-car">
                        Auction photos
                    </a>
                `;
            } else {
                container.innerHTML += `
                    <a href="#" class="bg-gray-700 image-link-car" style="pointer-events: none; cursor: not-allowed">
                        No auction photos
                    </a>
                `;
            }

            function copyLink(link) {
                navigator.clipboard.writeText(link).then(() => {
                    console.log("Link Copied:", link);
                    alert('The link was copied successfully');
                }).catch(err => {
                    console.error("Link Error:", err);
                });
            }

            const auctionLink = aucUrl;
            const receivedLink = photoUrl;

            console.log(auctionLink, receivedLink);

            if (isPhotoAvailable) {
                container.innerHTML += `
                    <a href="${photoUrl}" target="_blank" style="background: url('/static/images/car.jpg') no-repeat; background-position: center; background-size: cover" class="image-link-car">
                        Received photos
                    </a>
                    <div class="flex gap-2" style="flex-wrap: wrap; justify-content: space-between;">
                        <button id="auctionBtn" class="m-w-m text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-6 py-2.5 dark:bg-blue-600 dark:hover:bg-blue-700 focus:outline-none dark:focus:ring-blue-800">Copy Auction Link</button>
                        <button id="receivedBtn" class="m-w-m text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-6 py-2.5 dark:bg-blue-600 dark:hover:bg-blue-700 focus:outline-none dark:focus:ring-blue-800">Copy Received Link</button>
                    </div> 
                `;
            } else {
                container.innerHTML += `
                    <a href="#" class="bg-gray-700 image-link-car" style="pointer-events: none; cursor: not-allowed">
                        No received photos
                    </a>
                `;
            }

            document.getElementById("auctionBtn").addEventListener("click", () => copyLink(auctionLink));
            document.getElementById("receivedBtn").addEventListener("click", () => copyLink(receivedLink));

        } catch (error) {
            console.log('Create gallery error:', error);
            container.innerHTML = `
                <div class="text-red-500 p-4">
                    Error loading photos
                </div>
            `;
        }
    };

        if (photos) {
            // Use new updatePhotoSection function if available
            if (typeof updatePhotoSection === 'function') {
                updatePhotoSection(vinValue, shipping?.origin_port).then(() => {
                    modalLoader.style.display = 'none';
                    modalDataContainer.classList.remove('hidden');
                    
                    // Load order data from dispatch API after modal is shown
                    if (typeof loadOrderData === 'function') {
                        loadOrderData(vinValue);
                    }
                });
            } else {
                createPhotoGallery('modal-photos-received').then(() => {
                    modalLoader.style.display = 'none';
                    modalDataContainer.classList.remove('hidden');
                    
                    if (typeof loadOrderData === 'function') {
                        loadOrderData(vinValue);
                    }
                });
            }
        } else {
            // Use new updatePhotoSection function if available
            if (typeof updatePhotoSection === 'function') {
                updatePhotoSection(vinValue, shipping?.origin_port);
            }
            
            modalLoader.style.display = 'none';
            modalDataContainer.classList.remove('hidden');
            
            // Load order data from dispatch API after modal is shown
            if (typeof loadOrderData === 'function') {
                loadOrderData(vinValue);
            }
        }

        modalLoader.style.display = 'none';
        modalDataContainer.classList.remove('hidden');

    };


    const showToastNotification = (message, type = 'error') => {
        let toastContainer = document.getElementById('toast-container');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toast-container';
            toastContainer.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 10000;';
            document.body.appendChild(toastContainer);
        }

        const toast = document.createElement('div');
        const bgColor = type === 'error' ? 'bg-red-500' : 'bg-green-500';
        toast.className = bgColor + ' text-white px-6 py-3 rounded-lg shadow-lg mb-2 flex items-center space-x-2';
        toast.style.cssText = 'min-width: 300px; max-width: 500px;';
        
        toast.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg><span>' + message + '</span>';

        toastContainer.appendChild(toast);

        setTimeout(function() {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s';
            setTimeout(function() { toast.remove(); }, 300);
        }, 4000);
    };

    const showError = (message) => {
        console.error('Showing error:', message);
        
        // Закрываем модальное окно принудительно
        const modal = document.getElementById('modal');
        if (modal) {
            modal.style.display = 'none';
            modal.classList.remove('flex');
            modal.classList.add('hidden');
        }
        
        // Закрываем любые другие модальные окна
        document.querySelectorAll('[id*="modal"]').forEach(m => {
            m.style.display = 'none';
        });
        
        // Показываем ошибку под полем VIN
        const errorDiv = document.getElementById('vin-error-message');
        if (errorDiv) {
            // Находим span внутри div
            const span = errorDiv.querySelector('span');
            const textToShow = message || 'VIN not found in database';
            
            if (span) {
                span.textContent = textToShow;
                span.style.display = 'block';
            } else {
                // Если span нет, создаём его
                errorDiv.innerHTML = '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg><span style="display: block;">' + textToShow + '</span>';
            }
            
            errorDiv.classList.remove('hidden');
            errorDiv.style.display = 'flex';
            
            // Скрываем через 5 секунд
            setTimeout(() => {
                errorDiv.classList.add('hidden');
                errorDiv.style.display = 'none';
            }, 5000);
        }
    };

    trackVinButton.addEventListener('click', async (e) => {
        e.preventDefault();
        const vin = vinInput.value.trim();

        if (!vin) {
            alert('Please enter a VIN code or container number.');
            return;
        }

        console.log('Tracking VIN:', vin);

        resetModalContent();

        try {
            const fetchUrl = `/app/include/vin_api.php?vin=${encodeURIComponent(vin)}`;
            console.log('⬆️ Fetching VIN API:', fetchUrl);
            const response = await fetch(fetchUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            console.log('API response payload:', result);
            console.log('  ↳ order_status:', result?.data?.order_status);
            console.log('  ↳ shipping:', result?.data?.shipping);
            console.log('  ↳ vehicle_information (summary):', result?.data?.vehicle_information ? {
                vin: result?.data?.vehicle_information?.vin,
                make: result?.data?.vehicle_information?.make,
                model: result?.data?.vehicle_information?.model,
                year: result?.data?.vehicle_information?.year
            } : null);

            if (result.success) {
                    // Открываем модальное окно для правильного VIN
                    openModal();
                    populateModal(result.data);
                    // Post-population debug: verify the globals were set
                    console.log('Post-populate globals:', {
                        latestOrderStatus: window.latestOrderStatus,
                        latestShipment: window.latestShipment,
                        latestVehicle: window.latestVehicle
                    });
                    if (result.data.shipping.container) {
                    await fetchAndRenderContainerRoute(result.data.shipping.container);
                    } else {
                        document.getElementById('container-route-content').innerHTML = `
                            <div class="text-gray-500 italic">No container information available.</div>
                        `;
                    }
            } else {
                // Для ошибок показываем под полем, не открываем модальное окно
                showError(result.message);
            }
        } catch (error) {
            console.error('Fetch error:', error);
            // Для ошибок показываем под полем, не открываем модальное окно
            showError('VIN not found in database.');
        }


        async function fetchAndRenderContainerRoute(containerNumber) {
            const containerRouteContent = document.getElementById('container-route-content');
            containerRouteContent.innerHTML = `<div class="flex items-center space-x-2 text-gray-500">
                <svg class="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Fetching route data...</span>
            </div>`;

            try {
                const response = await fetch(`https://check.mtlworld.net/api/container-tracking?container=${containerNumber}`);
                const data = await response.json();

                if (data.success && data.route && data.route.length > 0) {
                    renderContainerRoute(data.route);
                } else {
                    containerRouteContent.innerHTML = `<div class="text-gray-500 italic">No route data found for this container.</div>`;
                }
            } catch (error) {
                console.error('Failed to fetch container route:', error);
                containerRouteContent.innerHTML = `<div class="text-red-500">Error loading container data.</div>`;
            }
        }

        function formatDate(dateString) {
            const date = new Date(dateString);
            return `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getFullYear().toString().slice(-2)} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        }

        function isPastDate(dateString) {
            return new Date(dateString) <= new Date();
        }

        function renderContainerRoute(routeData) {
            const containerRouteContent = document.getElementById('container-route-content');
            let html = '';

            routeData.forEach(city => {
                html += `
                    <div class="mb-4 last:mb-0">
                        <div class="flex items-center space-x-2 mb-2">
                            <i class="fas fa-map-marker-alt text-blue-600"></i>
                            <h4 class="font-semibold text-blue-800">${city.city}</h4>
                        </div>
                `;
                if (city.steps && city.steps.length > 0) {
                    html += `
                        <ol class="border-l border-gray-300 ml-2 pl-4 space-y-2">
                    `;
                    city.steps.forEach(step => {
                        if (isPastDate(new Date(step.action_date))) {
                            html += `
                                <li class="relative pb-2">
                                    <span class="absolute w-3 h-3 bg-green-500 rounded-full mt-1.5 -left-1.5 border border-white"></span>
                                    <div class="ml-4">
                                        <p class="text-gray-600"><span class="font-medium">${step.action_type}</span> on ${formatDate(step.action_date)}</p>
                                    </div>
                                </li>
                            `;
                        }
                        else {
                            html += `
                                <li class="relative pb-2">
                                    <span class="absolute w-3 h-3 bg-gray-300 rounded-full mt-1.5 -left-1.5 border border-white"></span>
                                    <div class="ml-4">
                                        <p class="text-gray-600"><span class="font-medium">${step.action_type}</span> on ${formatDate(step.action_date)}</p>
                                    </div>
                                </li>
                            `;
                        }
                    });
                    html += `
                        </ol>
                    </div>
                    `;
                } else {
                     html += `
                        <div class="text-gray-500 italic ml-6">No steps found for this location.</div>
                     </div>
                     `;
                }
            });

            containerRouteContent.innerHTML = html;
        }
    });

    vinInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            trackVinButton.click();
        }
    });

    closeModalBtn.addEventListener('click', closeModal);
    vinModal.addEventListener('click', (e) => {
        if (e.target === vinModal) {
            closeModal();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !vinModal.classList.contains('hidden')) {
            closeModal();
        }
    });

    console.log('VIN modal initialization complete');
});


document.addEventListener('DOMContentLoaded', () => {
    const mobileToggle = document.getElementById('mobile-tracking-toggle');
    const panel = document.getElementById('panel');
    const closeButton = document.getElementById('close-panel-button');

    const isMobile = () => window.innerWidth < 768;

    const togglePanel = (show) => {
        if (!isMobile()) return;

        if (show) {
            panel.style.display = 'block';
            panel.classList.add('open');
            mobileToggle.style.display = 'none';
        } else {
            panel.style.display = 'none';
            panel.classList.remove('open');
            mobileToggle.style.display = 'block';
        }
    };

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            togglePanel(true);
        });
    }

    if (closeButton) {
        closeButton.addEventListener('click', () => {
            togglePanel(false);
        });
    }

    if (isMobile()) {
        togglePanel(false);
    }
});

function populatePortSelects() {
    const originSelect = document.getElementById('origin');
    const destinationSelect = document.getElementById('destination');

    const portCoordinates = {
        'new york': [40.7589, -73.9851],
        'mersin': [36.8, 34.6333],
        'savannah': [32.0835, -81.0998],
        'algeciras': [36.1408, -5.4526],
        'dubai': [25.1054, 55.1328],
        'fuzhou': [25.9961, 119.5398],
        'singapore': [1.2952, 103.8642],
        'hamburg': [53.5499, 9.9822],
        'felixstowe': [51.9616, 1.3533],
        'qingdao': [36.0667, 120.3833],
        'shanghai': [31.23, 121.47],
        'kaohsiung': [22.6174, 120.2869],
        'manila': [14.5995, 120.9842],
        'ho chi minh city': [10.7769, 106.7009],
        'jebel ali': [25.0454, 55.076],
        'haifa': [32.8167, 34.9667],
        'ashdod': [31.8, 34.65],
        'jakarta': [-6.1751, 106.865],
        'surabaya': [-7.2575, 112.7521],
        'balboa': [8.9566, -79.552],
        'buenos aires': [-34.6037, -58.3816],
        'santos': [-23.9608, -46.3339],
        'rio de janeiro': [-22.9068, -43.1729],
        'suez canal': [29.9768, 32.5323],
        'port said': [31.265, 32.2965],
        'valencia': [39.4667, -0.375],
        'barcelona': [41.3851, 2.1734],
        'genoa': [44.4056, 8.9463],
        'milan': [45.4642, 9.1901],
        'la spezia': [44.107, 9.824],
        'savona': [44.3073, 8.4879],
        'marseille': [43.2965, 5.3698],
        'fos-sur-mer': [43.4357, 4.9083],
        'le havre': [49.4944, 0.1079],
        'antwerp': [51.2194, 4.4025],
        'rotterdam': [51.9225, 4.4792],
        'bremerhaven': [53.5471, 8.5714],
        'cuxhaven': [53.8687, 8.6946],
        'wilhelmshaven': [53.5243, 8.136],
        'klaipeda': [55.7032, 21.1443],
        'riga': [56.9496, 24.1052],
        'tallinn': [59.437, 24.7535],
        'helsinki': [60.1699, 24.9384],
        'st petersburg': [59.9343, 30.3351],
        'poti': [42.1425, 41.6728],
        'varna': [43.2046, 27.9105],
        'constanta': [44.1793, 28.6198],
        'odessa': [46.4825, 30.7233],
        'chornomorsk': [46.3021, 30.6483],
        'novorossiysk': [44.7214, 37.7686],
        'istanbul': [41.0082, 28.9784],
        'izmir': [38.4192, 27.1287],
        'lebanon': [33.8547, 35.8623],
        'beirut': [33.8938, 35.5018],
        'tripoli': [34.4371, 35.8368],
        'cyprus': [34.9458, 33.1451],
        'limassol': [34.6713, 33.0416],
        'greece': [39.0742, 21.8243],
        'piraeus': [37.9427, 23.6186],
        'thessaloniki': [40.6401, 22.9444],
        'aqaba': [29.5323, 35.0069],
        'jeddah': [21.4858, 39.1925],
        'dammam': [26.4384, 50.1039],
        'kuwait': [29.3759, 47.9774],
        'doha': [25.2854, 51.531],
        'khorfakkan': [25.3341, 56.342],
        'sohar': [24.3444, 56.6961],
        'abu dhabi': [24.4539, 54.3773],
        'mumbai': [19.076, 72.8777],
        'nhava sheva': [18.9667, 72.9333],
        'colombo': [6.9271, 79.8612],
        'chennai': [13.0827, 80.2707],
        'singapore': [1.2833, 103.8333],
        'hong kong': [22.3193, 114.1694],
        'shenzhen': [22.5431, 114.0579],
        'guangzhou': [23.1291, 113.2644],
        'xiamen': [24.4798, 118.0898],
        'ningbo': [29.8785, 121.5435],
        'dalian': [38.914, 121.6147],
        'tianjin': [39.0856, 117.2023],
        'seoul': [37.5665, 126.978],
        'busan': [35.1796, 129.0756],
        'tokyo': [35.6895, 139.6917],
        'osaka': [34.6937, 135.5022],
        'nagoya': [35.1815, 136.9064],
        'shimizu': [35.0211, 138.4414],
        'yokohama': [35.4478, 139.6426],
        'kobe': [34.6908, 135.1956],
        'singapore': [1.2903, 103.8519],
        'port kelang': [3.0039, 101.3916],
        'pasir gudang': [1.4589, 103.8821],
        'laem chabang': [13.1091, 100.9169],
        'bangkok': [13.7563, 100.5018],
        'da nang': [16.0544, 108.2022],
        'haiphong': [20.8449, 106.6881],
        'manila': [14.5995, 120.9842],
        'cebu': [10.3157, 123.8854],
        'melbourne': [-37.8136, 144.9631],
        'sydney': [-33.8688, 151.2093],
        'brisbane': [-27.4698, 153.0251],
        'fremantle': [-32.0569, 115.7431],
        'auckland': [-36.8485, 174.7633],
        'wellington': [-41.2865, 174.7762],
        'lyttelton': [-43.606, 172.716],
        'port chalmers': [-45.811, 170.618],
        'taipei': [25.033, 121.5654],
        'taichung': [24.1478, 120.6729],
        'kaohsiung': [22.6272, 120.3014],
        'hong kong': [22.2855, 114.1577],
        'shenzhen': [22.5424, 114.055],
        'singapore': [1.2903, 103.8519],
        'port kelang': [3.0039, 101.3916],
        'jebel ali': [25.0454, 55.076],
        'jeddah': [21.4858, 39.1925],
        'suez canal': [29.9768, 32.5323],
        'port said': [31.265, 32.2965],
        'rotterdam': [51.9225, 4.4792],
        'felixstowe': [51.9616, 1.3533],
        'antwerp': [51.2194, 4.4025],
        'hamburg': [53.5499, 9.9822],
        'bremerhaven': [53.5471, 8.5714],
        'san pedro': [33.7333, -118.2667],
        'long beach': [33.7667, -118.2],
        'oakland': [37.8044, -122.2712],
        'seattle': [47.6062, -122.3321],
        'vancouver': [49.2827, -123.1207],
        'prince rupert': [54.3167, -130.3167],
        'hong kong': [22.2855, 114.1577],
        'singapore': [1.2903, 103.8519],
        'suez canal': [29.9768, 32.5323],
        'rotterdam': [51.9225, 4.4792],
        'halifax': [44.6488, -63.5752],
        'montreal': [45.5017, -73.5673],
        'new orleans': [29.9546, -90.0751],
        'houston': [29.7604, -95.3698],
        'veracruz': [19.1804, -96.1408],
        'tampico': [22.2925, -97.8576],
        'cartagena': [10.3917, -75.4794],
        'panama': [8.9824, -79.5199],
        'kingston': [17.9712, -76.7901],
        'port of spain': [10.6667, -61.5167],
        'belawan': [3.7749, 98.6836],
        'singapore': [1.2903, 103.8519],
        'hong kong': [22.2855, 114.1577],
        'shanghai': [31.23, 121.47],
        'ningbo': [29.8785, 121.5435],
        'busan': [35.1796, 129.0756],
        'tokyo': [35.6895, 139.6917],
        'sydney': [-33.8688, 151.2093],
        'melbourne': [-37.8136, 144.9631],
        'brisbane': [-27.4698, 153.0251],
        'auckland': [-36.8485, 174.7633],
        'lyttelton': [-43.606, 172.716],
        'port chalmers': [-45.811, 170.618],
        'manzanillo': [19.0567, -104.3169],
        'lazaro cardenas': [17.9583, -102.2031],
        'callao': [-12.0464, -77.0428],
        'santiago': [-33.4489, -70.6693],
        'valparaiso': [-33.0472, -71.6127],
        'san antonio': [-33.5855, -71.6033],
        'lima': [-12.0464, -77.0428],
        'valparaiso': [-33.0472, -71.6127],
        'san antonio': [-33.5855, -71.6033],
        'rio de janeiro': [-22.9068, -43.1729],
        'buenos aires': [-34.6037, -58.3816],
        'montevideo': [-34.9033, -56.188],
        'santos': [-23.9608, -46.3339],
        'suape': [-8.4239, -34.9256],
        'salvador': [-12.9711, -38.5108],
        'fortaleza': [-3.7327, -38.5267],
        'suez canal': [29.9768, 32.5323],
        'port said': [31.265, 32.2965],
        'haifa': [32.8167, 34.9667],
        'ashdod': [31.8, 34.65],
        'amman': [31.9454, 35.9284],
        'aqaba': [29.5323, 35.0069],
        'dammam': [26.4384, 50.1039],
        'dubai': [25.2048, 55.2708],
        'muscat': [23.5859, 58.4059],
        'salalah': [17.0189, 54.0925],
        'hambantota': [6.134, 81.1187],
        'colombo': [6.9271, 79.8612],
        'chennai': [13.0827, 80.2707],
        'port kelang': [3.0039, 101.3916],
        'singapore': [1.2903, 103.8519],
        'bangkok': [13.7563, 100.5018],
        'laem chabang': [13.1091, 100.9169],
        'haiphong': [20.8449, 106.6881],
        'manila': [14.5995, 120.9842],
        'cebu': [10.3157, 123.8854],
        'jakarta': [-6.1751, 106.865],
        'surabaya': [-7.2575, 112.7521],
        'australia': [-25.2744, 133.7751],
        'fremantle': [-32.0569, 115.7431],
        'melbourne': [-37.8136, 144.9631],
        'sydney': [-33.8688, 151.2093],
        'brisbane': [-27.4698, 153.0251],
        'auckland': [-36.8485, 174.7633],
        'wellington': [-41.2865, 174.7762],
        'lyttelton': [-43.606, 172.716],
        'port chalmers': [-45.811, 170.618]
    };

    if (!originSelect || !destinationSelect) return;

    while (originSelect.options.length > 1) {
        originSelect.remove(1);
    }
    while (destinationSelect.options.length > 1) {
        destinationSelect.remove(1);
    }

    const portNames = Object.keys(portCoordinates).sort();

    portNames.forEach(portName => {
        const formattedName = portName.replace(/\b\w/g, l => l.toUpperCase());

        const option1 = document.createElement('option');
        option1.value = portName;
        option1.textContent = formattedName;
        originSelect.appendChild(option1.cloneNode(true));

        const option2 = option1.cloneNode(true);
        destinationSelect.appendChild(option2);
    });
}

document.addEventListener('DOMContentLoaded', populatePortSelects);

document.addEventListener('DOMContentLoaded', function() {
    const serviceCards = document.querySelectorAll('.service-card');

    serviceCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-4px) scale(1.02)';
        });

        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });

        card.addEventListener('click', function() {
            console.log('Service clicked:', this.querySelector('.service-title').textContent);
        });
    });
});

document.addEventListener('DOMContentLoaded', function() {
    const burger = document.querySelector('.header__burger');
    const nav = document.querySelector('.header__nav');
    const headerCenter = document.querySelector('.header__center');

    if (burger && nav) {
        burger.addEventListener('click', function() {
            burger.classList.toggle('active');
            nav.classList.toggle('active');
            headerCenter.style.display = 'flex';
            document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
        });

        const navLinks = nav.querySelectorAll('.header__nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (burger.classList.contains('active')) {
                    burger.classList.remove('active');
                    nav.classList.remove('active');
                    document.body.style.overflow = '';
                }
            });
        });
    }
});

function scrollToAnchor(event) {
  event.preventDefault();

  const targetId = this.getAttribute('href');
  const targetElement = document.querySelector(targetId);

  if (targetElement) {
    const header = document.querySelector('.header');
    const headerHeight = header ? header.offsetHeight : 0;
    const offset = 15;

    const elementPosition = targetElement.offsetTop - headerHeight - offset;

    window.scrollTo({
      top: elementPosition,
      behavior: 'smooth'
    });
  }
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', scrollToAnchor);
});

document.addEventListener('DOMContentLoaded', function() {
    const privacyModal = document.getElementById('privacy-modal');
    const termsModal = document.getElementById('terms-modal');
    const privacyLink = document.getElementById('privacy-link');
    const termsLink = document.getElementById('terms-link');

    const closePrivacyModal = document.getElementById('close-privacy-modal');
    const closeTermsModal = document.getElementById('close-terms-modal');
    const acceptPrivacy = document.getElementById('accept-privacy');
    const acceptTerms = document.getElementById('accept-terms');

    if (privacyLink) {
        privacyLink.addEventListener('click', function(e) {
            e.preventDefault();
            privacyModal.classList.remove('hidden');
            if (window.ModalManager && typeof window.ModalManager.open === 'function') {
                window.ModalManager.open();
            } else {
                document.body.style.overflow = 'hidden';
                document.body.classList.add('modal-open');
                document.documentElement.classList.add('modal-open');
            }
        });
    }

    if (termsLink) {
        termsLink.addEventListener('click', function(e) {
            e.preventDefault();
            termsModal.classList.remove('hidden');
            if (window.ModalManager && typeof window.ModalManager.open === 'function') {
                window.ModalManager.open();
            } else {
                document.body.style.overflow = 'hidden';
                document.body.classList.add('modal-open');
                document.documentElement.classList.add('modal-open');
            }
        });
    }

    function closeModals() {
        privacyModal.classList.add('hidden');
        termsModal.classList.add('hidden');
        if (window.ModalManager && typeof window.ModalManager.close === 'function') {
            window.ModalManager.close();
        } else {
            document.body.style.overflow = 'auto';
            document.body.classList.remove('modal-open');
            document.documentElement.classList.remove('modal-open');
        }
    }

    if (closePrivacyModal) closePrivacyModal.addEventListener('click', closeModals);
    if (closeTermsModal) closeTermsModal.addEventListener('click', closeModals);
    if (acceptPrivacy) acceptPrivacy.addEventListener('click', closeModals);
    if (acceptTerms) acceptTerms.addEventListener('click', closeModals);

    privacyModal.addEventListener('click', function(e) {
        if (e.target === privacyModal) closeModals();
    });

    termsModal.addEventListener('click', function(e) {
        if (e.target === termsModal) closeModals();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeModals();
    });
});

// Плавный скролл с учетом шапки
document.addEventListener('DOMContentLoaded', function() {
    // Находим все якорные ссылки
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    
    anchorLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            
            // Пропускаем # и пустые ссылки
            if (href === '#' || href === '') return;
            
            const targetId = href.substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                e.preventDefault();
                
                // Высота шапки
                const headerHeight = 90; // Можно настроить
                
                // Позиция элемента
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerHeight;
                
                // Плавный скролл
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
});


// Анимация счетчика для цифр (20000, 30+, 6, Global)
function animateCounter(element, target, duration = 2000, suffix = '') {
    const start = 0;
    const increment = target / (duration / 16); // 60 FPS
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(current).toLocaleString() + suffix;
    }, 16);
}

// Intersection Observer для запуска анимации при скролле
const observerOptions = {
    threshold: 0.5,
    rootMargin: '0px'
};

const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting && !entry.target.classList.contains('animated')) {
            entry.target.classList.add('animated');
            
            const target = parseInt(entry.target.getAttribute('data-target'));
            const suffix = entry.target.getAttribute('data-suffix') || '';
            
            animateCounter(entry.target, target, 2000, suffix);
        }
    });
}, observerOptions);

// Запускаем при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    // Находим все элементы с классом counter
    const counters = document.querySelectorAll('.counter-animate');
    
    counters.forEach(counter => {
        counterObserver.observe(counter);
    });
});


// Фикс высоты карты в мобильной версии
document.addEventListener('DOMContentLoaded', function() {
    function fixMobileMapHeight() {
        if (window.innerWidth <= 768) {
            const track = document.getElementById('track');
            const map = document.getElementById('map');
            
            if (track && map) {
                // Делаем карту fixed
                // track.style.position = 'fixed'; // Убрано - нужен скролл
                // track.style.top = '0';
                // track.style.left = '0';
                // track.style.right = '0';
                // track.style.bottom = '0';
                track.style.height = '100vh';
                track.style.minHeight = '100vh';
                track.style.maxHeight = '100vh';
                // track.style.zIndex = '1';
                
                map.style.height = '100vh';
                map.style.minHeight = '100vh';
                map.style.maxHeight = '100vh';
                
                console.log('Mobile map fixed to 100vh');
            }
        }
    }
    
    // Применяем при загрузке
    fixMobileMapHeight();
    
    // Применяем при изменении размера окна
    window.addEventListener('resize', fixMobileMapHeight);
});


// Уменьшение шапки при скролле (только мобильная)
window.addEventListener('scroll', function() {
    if (window.innerWidth <= 768) {
        const header = document.querySelector('.header');
        if (header) {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }
    }
});


// Автоматическое открытие VIN из URL
document.addEventListener('DOMContentLoaded', function() {
    // Получаем VIN из URL (например, /1C4SDJCT9LC253331 или /1C4SDJCT9LC253331/)
    const path = window.location.pathname;
    console.log('Current path:', path);
    
    // Пробуем с слэшем и без
    const vinMatch = path.match(/\/([A-HJ-NPR-Z0-9]{17})\/?$/i);
    
    if (vinMatch) {
        const vin = vinMatch[1];
        console.log('VIN found in URL:', vin);
        
        // Вставляем VIN в поле
        const vinInput = document.getElementById('vin-input');
        if (vinInput) {
            vinInput.value = vin;
            console.log('VIN inserted into field:', vin);
            
            // Автоматически нажимаем Track
            setTimeout(() => {
                const trackButton = document.getElementById('track-vin-button');
                if (trackButton) {
                    trackButton.click();
                    console.log('Auto-search VIN:', vin);
                } else {
                    console.error('Track button not found!');
                }
            }, 500);  // Быстрая загрузка
        } else {
            console.error('VIN field not found!');
        }
    } else {
        console.log('VIN not found in URL. Path:', path);
    }
});
