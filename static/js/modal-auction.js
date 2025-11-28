/**
 * Auction Details Management
 * Handles loading order data from dispatch API and managing Auction Details section visibility
 */

// API Configuration - используем Django proxy для обхода CORS
const DISPATCH_API_URL = '/api/orders/vin/';
const DISPATCH_API_TOKEN = '0rGrNYmDc49iDZ9de2SSrPcfzAqIbAmeQuGfZ6dI1oZraYFUD2ZQWtqkzjBjXHXJ';

/**
 * Load order data from dispatch API
 */
async function loadOrderData(vin) {
    console.log('🔍 Loading order data for VIN:', vin);
    
    if (!vin || vin === 'N/A') {
        console.warn('⚠️ Invalid VIN, skipping order data load');
        checkAndHideAuctionDetails();
        return;
    }

    try {
        const response = await fetch(`${DISPATCH_API_URL}${vin}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                console.log('ℹ️ No order data found for this VIN');
            } else {
                console.warn(`⚠️ API returned status: ${response.status}`);
            }
            checkAndHideAuctionDetails();
            
            // ❌ УДАЛЕНО: Timeline вызовы убраны - timeline уже отрисован из main.js
            // main.js вызывает renderShipmentTimeline с правильным статусом из order_status.current_status
            
            return;
        }

        const result = await response.json();
        console.log('✅ Order data loaded:', result);

        // Extract actual order data from wrapper
        const orderData = result.success ? result.data : result;
        console.log('📦 Extracted order data:', orderData);

        // Update Auction Details fields
        updateAuctionDetails(orderData);
        
        // Check if we should hide/show the section
        checkAndHideAuctionDetails();
        
        // ❌ УДАЛЕНО: renderShipmentTimeline вызовы - timeline рендерится из main.js с правильным статусом
        // Timeline уже отрисован в main.js после populateModal с currentStatus из order_status.current_status

    } catch (error) {
        console.error('❌ Error loading order data:', error);
        checkAndHideAuctionDetails();
    }
}

/**
 * Update Auction Details fields with order data
 */
function updateAuctionDetails(orderData) {
    console.log('📝 updateAuctionDetails called with:', orderData);
    
    const setText = (id, text) => {
        const el = document.getElementById(id);
        console.log(`  Setting ${id} = "${text || 'N/A'}" (element exists: ${!!el})`);
        if (el) el.textContent = text || 'N/A';
    };

    // Buyer Number
    setText('modal-buyer-number', orderData.buyer_number);

    // Order Number
    setText('modal-order-number', orderData.order_number);

    // Load Number
    setText('modal-load-number', orderData.load_number);

    // Pickup Location
    setText('modal-pickup-location', orderData.pickup_location);

    // Delivery Branch (уже может быть установлено из auction данных, не перезаписываем если есть)
    const deliveryEl = document.getElementById('modal-delivery');
    console.log(`  Checking modal-delivery: exists=${!!deliveryEl}, current="${deliveryEl?.textContent}"`);
    if (deliveryEl && (!deliveryEl.textContent || deliveryEl.textContent === 'N/A')) {
        setText('modal-delivery', orderData.delivery_location);
    }

    // Created At
    setText('modal-created-at', orderData.created_at);

    // Order Status - конвертируем в читаемый вид
    const statusMap = {
        'vehicle_picked_up': 'Vehicle Picked Up',
        'pending': 'Pending',
        'in_transit': 'In Transit',
        'delivered': 'Delivered',
        'cancelled': 'Cancelled'
    };
    const readableStatus = statusMap[orderData.status] || orderData.status;
    setText('modal-order-status', readableStatus);

    console.log('✅ Auction details updated with order data');
}

/**
 * Check all Auction Details fields and hide section if no valid data
 */
function checkAndHideAuctionDetails() {
    console.log('🔎 checkAndHideAuctionDetails() called at', new Date().toISOString());
    
    const auctionSection = document.getElementById('auction-details-section');
    if (!auctionSection) {
        console.warn('⚠️ auction-details-section element not found!');
        return;
    }
    
    console.log('📊 Current Auction Section display:', auctionSection.style.display);

    // Function to check if value is invalid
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

    // Get values of all fields (EXCLUDING Sale Origin and Created At from check)
    const buyerNumber = document.getElementById('modal-buyer-number')?.textContent?.trim();
    const orderNumber = document.getElementById('modal-order-number')?.textContent?.trim();
    const loadNumber = document.getElementById('modal-load-number')?.textContent?.trim();
    const pickupLocation = document.getElementById('modal-pickup-location')?.textContent?.trim();
    const deliveryBranch = document.getElementById('modal-delivery')?.textContent?.trim();
    const orderStatus = document.getElementById('modal-order-status')?.textContent?.trim();
    const auction = document.getElementById('modal-auction')?.textContent?.trim();

    // Check each field
    const buyerNumberValid = !isInvalidValue(buyerNumber);
    const orderNumberValid = !isInvalidValue(orderNumber);
    const loadNumberValid = !isInvalidValue(loadNumber);
    const pickupLocationValid = !isInvalidValue(pickupLocation);
    const deliveryBranchValid = !isInvalidValue(deliveryBranch);
    const orderStatusValid = !isInvalidValue(orderStatus);
    const auctionValid = !isInvalidValue(auction);

    // Check if we have at least one valid value
    const hasValidData = buyerNumberValid || orderNumberValid || loadNumberValid || 
                       pickupLocationValid || deliveryBranchValid || 
                       orderStatusValid || auctionValid;

    console.log('🔍 Final Auction Details Check:', {
        fields: {
            buyerNumber: { value: buyerNumber, valid: buyerNumberValid },
            orderNumber: { value: orderNumber, valid: orderNumberValid },
            loadNumber: { value: loadNumber, valid: loadNumberValid },
            pickupLocation: { value: pickupLocation, valid: pickupLocationValid },
            deliveryBranch: { value: deliveryBranch, valid: deliveryBranchValid },
            status: { value: orderStatus, valid: orderStatusValid },
            auction: { value: auction, valid: auctionValid }
        },
        hasValidData,
        decision: hasValidData ? '✅ SHOW' : '❌ HIDE'
    });
    
    console.log('📊 Valid fields count:', [
        buyerNumberValid, orderNumberValid, loadNumberValid,
        pickupLocationValid, deliveryBranchValid, orderStatusValid, auctionValid
    ].filter(Boolean).length, 'out of 7');

    // Manage Vehicle Information layout
    const vehicleInfoSection = document.getElementById('vehicle-info-container');
    
    console.log('🎨 Vehicle Info Container element check:', {
        exists: !!vehicleInfoSection,
        currentDisplay: vehicleInfoSection?.style?.display,
        currentClasses: vehicleInfoSection?.className
    });
    
    if (!hasValidData) {
        // Auction Details hidden → Vehicle Information VERTICAL
        auctionSection.style.display = 'none';
        if (vehicleInfoSection) {
            vehicleInfoSection.classList.remove('vehicle-info-horizontal');
            vehicleInfoSection.classList.add('vehicle-info-vertical');
            vehicleInfoSection.style.display = 'block';
        }
        console.log('❌ Auction Details section HIDDEN - no valid data');
        console.log('🔄 Vehicle Information → VERTICAL layout');
        
        // ЖЕСТКАЯ МЕРА: Применяем inline стили для гарантии
        const fieldsContainer = document.getElementById('vehicle-info-fields');
        if (fieldsContainer) {
            fieldsContainer.style.display = 'grid';
            fieldsContainer.style.gridTemplateColumns = 'repeat(2, 1fr)';
            fieldsContainer.style.flexDirection = '';
            fieldsContainer.style.flexWrap = '';
            console.log('   🔧 Applied INLINE GRID styles to #vehicle-info-fields');
        }
    } else {
        // Auction Details shown → Vehicle Information HORIZONTAL
        auctionSection.style.display = 'block';
        if (vehicleInfoSection) {
            vehicleInfoSection.classList.remove('vehicle-info-vertical');
            vehicleInfoSection.classList.add('vehicle-info-horizontal');
            vehicleInfoSection.style.display = 'block';
        }
        console.log('✅ Auction Details section SHOWN - has valid data');
        console.log('🔄 Vehicle Information → HORIZONTAL layout');
        
        // ЖЕСТКАЯ МЕРА: Применяем inline стили для гарантии
        const fieldsContainer = document.getElementById('vehicle-info-fields');
        if (fieldsContainer) {
            fieldsContainer.style.display = 'flex';
            fieldsContainer.style.gridTemplateColumns = '';
            fieldsContainer.style.flexDirection = 'row';
            fieldsContainer.style.flexWrap = 'nowrap';
            fieldsContainer.style.gap = '1.25rem';
            fieldsContainer.style.alignItems = 'center';
            fieldsContainer.style.fontSize = '0.7rem';
            fieldsContainer.style.lineHeight = '1rem';
            console.log('   🔧 Applied INLINE FLEX styles to #vehicle-info-fields');
        }
        
        // Применяем логику сворачивания для Engine
        setTimeout(() => setupEngineExpandCollapse(), 100);
    }

    // Guarantee: Vehicle Information always visible
    if (vehicleInfoSection) {
        vehicleInfoSection.style.display = 'block';
        console.log('✅ Vehicle Information section guaranteed visible');
        console.log('   Final display:', vehicleInfoSection.style.display);
        console.log('   Final classes:', vehicleInfoSection.className);
        
        // ДИАГНОСТИКА: Проверяем computed styles для #vehicle-info-fields
        setTimeout(() => {
            const fieldsContainer = document.getElementById('vehicle-info-fields');
            if (fieldsContainer) {
                const computedStyle = window.getComputedStyle(fieldsContainer);
                console.log('🔬 COMPUTED STYLES для #vehicle-info-fields:');
                console.log('   display:', computedStyle.display);
                console.log('   grid-template-columns:', computedStyle.gridTemplateColumns);
                console.log('   flex-direction:', computedStyle.flexDirection);
                console.log('   flex-wrap:', computedStyle.flexWrap);
                console.log('   gap:', computedStyle.gap);
                console.log('   Window width:', window.innerWidth);
            }
        }, 100);
    } else {
        console.error('❌ vehicle-info-container NOT FOUND!');
    }
}

/**
 * Update vehicle specs in header (Year Make Model)
 */
function updateVehicleSpecs(vehicle) {
    const specsEl = document.getElementById('modal-specs');
    if (!specsEl || !vehicle) return;

    const year = vehicle.year || '';
    const make = vehicle.make || '';
    const model = vehicle.model || '';

    const specs = `${year} ${make} ${model}`.trim();
    specsEl.textContent = specs || '';
    
    console.log('✅ Vehicle specs updated:', specs);
}

/**
 * Check if photo URL is available
 */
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

/**
 * Get auction photos data via CORS proxy
 */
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

/**
 * Create auction gallery page (matching filefrombrowser.js structure)
 */
function createAuctionGalleryPage(photoData) {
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
                <button class="close-btn" onclick="window.close()">✕</button>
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
}

/**
 * Copy photo link to clipboard
 */
function copyPhotoLink(link) {
    navigator.clipboard.writeText(link).then(() => {
        console.log("Link Copied:", link);
        alert('The link was copied successfully');
    }).catch(err => {
        console.error("Link Error:", err);
    });
}

/**
 * Open auction photos in a gallery view
 */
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

/**
 * Update photo section with auction and received photos
 */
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

        // Determine photo URLs based on origin port
        let photoUrl = '';
        const aucUrl = `https://auctionpics.mtlworld.win/api/photos/${vin}`;

        if (originPort && (originPort.toLowerCase().includes('new york') || originPort.toLowerCase().includes('ny'))) {
            photoUrl = `https://valetapp.pro/v/${vin}`;
            console.log('📍 Using New York received photo URL:', { photoUrl, aucUrl });
        } else {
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

            if (auctionData && auctionData.photos && Array.isArray(auctionData.photos) && auctionData.photos.length > 0) {
                const firstPhotoPath = auctionData.photos[0];
                firstAuctionPhotoUrl = `https://auctionpics.mtlworld.win${firstPhotoPath}`;
                console.log('🎯 First auction photo:', firstAuctionPhotoUrl);
            }

            // Populate auction and delivery information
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
        if (auctionData && auctionData.photos && Array.isArray(auctionData.photos) && auctionData.photos.length > 1) {
            const secondPhotoPath = auctionData.photos[1];
            firstReceivedPhotoUrl = `https://auctionpics.mtlworld.win${secondPhotoPath}`;
            console.log('🎯 Using second auction photo as received photo background:', firstReceivedPhotoUrl);
        }

        // Clear container
        photosContainer.innerHTML = "";

        // Create wrapper for vertical layout
        const photosWrapper = document.createElement('div');
        photosWrapper.className = 'photos-wrapper';

        // Auction Photos Card
        const auctionCard = document.createElement('div');
        auctionCard.className = 'photo-card';

        const hasAuctionPhotos = auctionData && auctionData.photos && Array.isArray(auctionData.photos) && auctionData.photos.length > 0;

        if (isAucAvailable && hasAuctionPhotos) {
            const galleryPageUrl = createAuctionGalleryPage(auctionData);
            auctionCard.innerHTML = `
                <div class="photo-card-image photo-card-compact" style="background-image: url('${firstAuctionPhotoUrl}'); background-position: center; background-size: cover;">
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
        } else if (isAucAvailable && !auctionData) {
            auctionCard.innerHTML = `
                <div class="photo-card-image photo-card-compact photo-card-disabled" style="background-image: url('/static/images/auc.jpg'); background-position: center; background-size: cover;">
                    <div class="photo-overlay">
                        <span class="photo-label"><i class="fas fa-gavel"></i> Auction Photos</span>
                        <span class="photo-status">No Photos Found</span>
                    </div>
                </div>
            `;
        } else if (isAucAvailable && auctionData && !hasAuctionPhotos) {
            auctionCard.innerHTML = `
                <div class="photo-card-image photo-card-compact photo-card-disabled" style="background-image: url('/static/images/auc.jpg'); background-position: center; background-size: cover;">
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
        } else {
            auctionCard.innerHTML = `
                <div class="photo-card-image photo-card-compact photo-card-disabled" style="background-image: url('/static/images/auc.jpg'); background-position: center; background-size: cover;">
                    <div class="photo-overlay">
                        <span class="photo-label"><i class="fas fa-gavel"></i> Auction Photos</span>
                        <span class="photo-status">Not Available</span>
                    </div>
                </div>
                <div class="photo-card-actions">
                    <button disabled class="photo-btn photo-btn-text photo-btn-disabled" title="Service unavailable">
                        <i class="fas fa-ban"></i> <span class="btn-text">No Link</span>
                    </button>
                    <button disabled class="photo-btn photo-btn-text photo-btn-disabled" title="Service unavailable">
                        <i class="fas fa-times-circle"></i> <span class="btn-text">Unavailable</span>
                    </button>
                </div>
            `;
        }

        // Received Photos Card
        const receivedCard = document.createElement('div');
        receivedCard.className = 'photo-card';

        if (isPhotoAvailable) {
            receivedCard.innerHTML = `
                <div class="photo-card-image photo-card-compact" style="background-image: url('${firstReceivedPhotoUrl}'); background-position: center; background-size: cover;">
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
        } else {
            receivedCard.innerHTML = `
                <div class="photo-card-image photo-card-compact photo-card-disabled" style="background-image: url('/static/images/car.jpg'); background-position: center; background-size: cover;">
                    <div class="photo-overlay">
                        <span class="photo-label"><i class="fas fa-box-open"></i> Received Photos</span>
                        <span class="photo-status">Not Available</span>
                    </div>
                </div>
                <div class="photo-card-actions">
                    <button disabled class="photo-btn photo-btn-text photo-btn-disabled" title="No photos available">
                        <i class="fas fa-ban"></i> <span class="btn-text">No Link</span>
                    </button>
                    <button disabled class="photo-btn photo-btn-text photo-btn-disabled" title="No photos available">
                        <i class="fas fa-times-circle"></i> <span class="btn-text">Unavailable</span>
                    </button>
                </div>
            `;
        }

        photosWrapper.appendChild(auctionCard);
        photosWrapper.appendChild(receivedCard);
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
            console.log('🎨 Inline styles removed, CSS rules applied');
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

/**
 * Функция для сворачивания/разворачивания Engine текста если длиннее лимита
 */
function setupEngineExpandCollapse() {
    const engineValueElement = document.getElementById('modal-engine');
    if (!engineValueElement) return;
    // If modal already contains structured engine text (modal-engine-text + modal-engine-more), don't overwrite
    if (engineValueElement.querySelector('#modal-engine-text') && engineValueElement.querySelector('#modal-engine-more')) {
        return;
    }
    const engineText = engineValueElement.textContent.trim();
    
    // Если текст короче лимита или это "N/A", ничего не делаем
    const maxLength = 40;
    if (engineText.length <= maxLength || engineText === 'N/A') {
        return;
    }
    
    console.log('🔧 Engine text длиннее 20 символов, добавляем expand/collapse');
    
    // Создаем сокращенную и полную версии
    const truncatedText = engineText.substring(0, maxLength);
    
    // Создаем HTML с кнопками
    engineValueElement.innerHTML = `
        <span class="field-value-truncated">
            ${truncatedText}...
            <span class="expand-btn" onclick="toggleEngineText(true)">more</span>
        </span>
        <span class="field-value-full" style="display: none;">
            ${engineText}
            <span class="expand-btn" onclick="toggleEngineText(false)">...less</span>
        </span>
    `;
}

/**
 * Переключение между сокращенным и полным текстом Engine
 */
function toggleEngineText(showFull) {
    const engineValueElement = document.getElementById('modal-engine');
    if (!engineValueElement) return;
    
    const truncated = engineValueElement.querySelector('.field-value-truncated');
    const full = engineValueElement.querySelector('.field-value-full');
    
    if (showFull) {
        truncated.style.display = 'none';
        full.style.display = 'inline';
        console.log('📖 Engine text expanded');
    } else {
        truncated.style.display = 'inline';
        full.style.display = 'none';
        console.log('📕 Engine text collapsed');
    }
}

// Export functions
window.loadOrderData = loadOrderData;
window.checkAndHideAuctionDetails = checkAndHideAuctionDetails;
window.updateAuctionDetails = updateAuctionDetails;
window.updateVehicleSpecs = updateVehicleSpecs;
window.updatePhotoSection = updatePhotoSection;
window.copyPhotoLink = copyPhotoLink;
window.openAuctionPhotos = openAuctionPhotos;
window.setupEngineExpandCollapse = setupEngineExpandCollapse;
window.toggleEngineText = toggleEngineText;

console.log('✅ modal-auction.js loaded');
