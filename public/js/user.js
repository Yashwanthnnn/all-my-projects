document.addEventListener('DOMContentLoaded', () => {
  const socket = io();
  const userId = document.getElementById('user-id').value;
  
  let map;
  let userLocationMarker;
  const busMarkers = {};
  let currentUserPosition = null;
  let allBuses = [];

  // Initialize map
  function initMap() {
    map = L.map('map').setView([0, 0], 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Initialize UI elements
    initUI();
    
    // Load all buses
    loadAllBuses();
  }

  function initUI() {
    // Close info panel button
    document.getElementById('close-info').addEventListener('click', () => {
      document.getElementById('bus-info').style.display = 'none';
    });

    // Show all buses button
    document.getElementById('show-all').addEventListener('click', () => {
      zoomToAllBuses();
    });

    // Locate me button
    document.getElementById('locate-me').addEventListener('click', () => {
      locateUser();
    });

    // Search form
    document.getElementById('search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const from = document.getElementById('from').value.trim();
      const to = document.getElementById('to').value.trim();
      
      if (from && to) {
        searchBuses(from, to);
      } else {
        loadAllBuses();
      }
    });
  }

  // Load all buses
  function loadAllBuses() {
    fetch('/api/buses')
      .then(response => response.json())
      .then(buses => {
        allBuses = buses;
        updateBusList(buses);
        updateBusMarkers(buses);
      })
      .catch(error => {
        console.error('Error loading buses:', error);
      });
  }

  // Update bus list in sidebar
  function updateBusList(buses) {
    const container = document.getElementById('buses-container');
    container.innerHTML = '';
    
    buses.forEach(bus => {
      const busElement = document.createElement('div');
      busElement.className = 'bus-item';
      busElement.dataset.busNumber = bus.busNumber;
      busElement.innerHTML = `
        <div class="bus-item-header">
          <span class="bus-number">${bus.busNumber}</span>
          <span class="status-badge ${bus.isActive ? 'active' : 'inactive'}">
            ${bus.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
        <div class="bus-route">
          <span class="from">${bus.from}</span>
          <i class="fas fa-arrow-right"></i>
          <span class="to">${bus.to}</span>
        </div>
        <button class="btn btn-sm btn-outline track-btn" data-bus-number="${bus.busNumber}">
          <i class="fas fa-map-marked-alt"></i> Track
        </button>
      `;
      container.appendChild(busElement);
      
      // Add click event to track button
      busElement.querySelector('.track-btn').addEventListener('click', () => {
        trackBus(bus.busNumber);
      });
    });
  }

  // Update all bus markers on map
  function updateBusMarkers(buses) {
    // Clear existing markers
    Object.values(busMarkers).forEach(marker => map.removeLayer(marker));
    
    // Create new markers
    buses.forEach(bus => {
      createBusMarker(bus);
    });
  }

  // Create individual bus marker
  function createBusMarker(bus) {
    const { busNumber, from, to, location, isActive } = bus;
    const [lng, lat] = location?.coordinates || [0, 0];

    if (!lat || !lng) return;

    // Custom bus icon
    const busIcon = L.divIcon({
      html: `
        <div class="bus-marker ${isActive ? 'active' : 'inactive'}">
          <i class="fas fa-bus"></i>
          <span class="bus-number">${busNumber}</span>
        </div>
      `,
      iconSize: [40, 40],
      className: 'bus-marker-container'
    });

    // Create marker
    busMarkers[busNumber] = L.marker([lat, lng], { 
      icon: busIcon,
      busData: bus
    }).addTo(map);

    // Add click event
    busMarkers[busNumber].on('click', () => {
      showBusInfo(bus);
    });
  }

  // Show bus information in panel
  function showBusInfo(bus) {
    const infoContent = document.getElementById('bus-info-content');
    infoContent.innerHTML = `
      <div class="bus-details">
        <h4>Bus ${bus.busNumber}</h4>
        <div class="detail-row">
          <span class="label"><i class="fas fa-route"></i> Route:</span>
          <span class="value">${bus.from} → ${bus.to}</span>
        </div>
        <div class="detail-row">
          <span class="label"><i class="fas fa-info-circle"></i> Status:</span>
          <span class="value status ${bus.isActive ? 'active' : 'inactive'}">
            ${bus.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
        ${bus.lastUpdated ? `
          <div class="detail-row">
            <span class="label"><i class="fas fa-clock"></i> Last Updated:</span>
            <span class="value">${new Date(bus.lastUpdated).toLocaleString()}</span>
          </div>
        ` : ''}
        <div class="actions">
          <button class="btn btn-primary btn-block track-btn" data-bus-number="${bus.busNumber}">
            <i class="fas fa-map-marked-alt"></i> Track This Bus
          </button>
        </div>
      </div>
    `;
    
    // Add track button event
    infoContent.querySelector('.track-btn').addEventListener('click', () => {
      trackBus(bus.busNumber);
    });
    
    document.getElementById('bus-info').style.display = 'block';
  }

  // Track specific bus
  function trackBus(busNumber) {
    if (busMarkers[busNumber]) {
      const bus = busMarkers[busNumber].options.busData;
      const [lng, lat] = bus.location.coordinates;
      map.setView([lat, lng], 15);
      busMarkers[busNumber].openPopup();
      showBusInfo(bus);
    }
  }

  // Search buses by route
  function searchBuses(from, to) {
    const filteredBuses = allBuses.filter(bus => 
      bus.from.toLowerCase().includes(from.toLowerCase()) && 
      bus.to.toLowerCase().includes(to.toLowerCase())
    );
    
    updateBusList(filteredBuses);
    updateBusMarkers(filteredBuses);
    
    if (filteredBuses.length > 0) {
      zoomToBuses(filteredBuses);
    }
  }

  // Zoom to show all buses
  function zoomToAllBuses() {
    if (allBuses.length > 0) {
      zoomToBuses(allBuses);
    }
  }

  // Zoom to specific set of buses
  function zoomToBuses(buses) {
    const bounds = L.latLngBounds();
    
    buses.forEach(bus => {
      if (bus.location?.coordinates) {
        const [lng, lat] = bus.location.coordinates;
        bounds.extend([lat, lng]);
      }
    });
    
    if (!bounds.isValid()) return;
    
    // If only one bus, zoom to it directly
    if (buses.length === 1) {
      const [lng, lat] = buses[0].location.coordinates;
      map.setView([lat, lng], 15);
    } else {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }

  // Locate user and zoom to their location
  function locateUser() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          currentUserPosition = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          
          // Update or create user location marker
          if (userLocationMarker) {
            userLocationMarker.setLatLng(currentUserPosition);
          } else {
            const userIcon = L.divIcon({
              html: '<i class="fas fa-user" style="color: #3498db"></i>',
              iconSize: [30, 30],
              className: 'user-marker'
            });
            
            userLocationMarker = L.marker(currentUserPosition, {
              icon: userIcon
            }).addTo(map);
          }
          
          map.setView(currentUserPosition, 15);
        },
        (error) => {
          console.error('Geolocation error:', error);
          alert('Unable to retrieve your location');
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      alert('Geolocation is not supported by your browser');
    }
  }

  // Socket.io listeners
  socket.on('bus-update', (busData) => {
    // Update or create bus marker
    if (busMarkers[busData.busNumber]) {
      busMarkers[busData.busNumber].setLatLng([
        busData.location.coordinates[1], 
        busData.location.coordinates[0]
      ]);
      busMarkers[busData.busNumber].options.busData = busData;
    } else {
      createBusMarker(busData);
    }
    
    // Update bus list if needed
    const existingBus = allBuses.find(b => b.busNumber === busData.busNumber);
    if (existingBus) {
      Object.assign(existingBus, busData);
      updateBusList(allBuses);
    }
  });

  // Initialize the map
  initMap();
});