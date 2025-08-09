document.addEventListener('DOMContentLoaded', () => {
  const socket = io();
  const driverId = document.getElementById('driver-id').value;
  const busNumber = document.getElementById('bus-number').value;
  const locationForm = document.getElementById('location-form');
  
  let map;
  let marker;
  let watchId;
  let currentPosition = null;
  
  // Initialize map
  function initMap() {
    map = L.map('map').setView([0, 0], 15);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    startTracking();
  }
  
  // Start tracking driver's location
  function startTracking() {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
    }
    
    const options = {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0
    };
    
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        currentPosition = { lat: latitude, lng: longitude };
        updateLocation(latitude, longitude);
      },
      (error) => {
        console.error('Geolocation error:', error);
      },
      options
    );
  }
  
  // Update driver's location on the map and send to server
  function updateLocation(lat, lng) {
    const from = document.getElementById('from').value;
    const to = document.getElementById('to').value;
    
    if (!from || !to) {
      alert('Please enter "From" and "To" locations');
      return;
    }
    
    // Update map view
    map.setView([lat, lng], 15);
    
    // Update or create marker
    if (marker) {
      marker.setLatLng([lat, lng])
            .setPopupContent(`Bus: ${busNumber}<br>From: ${from}<br>To: ${to}`);
    } else {
      marker = L.marker([lat, lng]).addTo(map)
        .bindPopup(`Bus: ${busNumber}<br>From: ${from}<br>To: ${to}`)
        .openPopup();
    }
    
    // Send location to server
    socket.emit('driver-location-update', {
      driverId,
      busNumber,
      lat,
      lng,
      from,
      to
    });
  }
  
  // Handle form submission for updating route
  locationForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const from = document.getElementById('from').value;
    const to = document.getElementById('to').value;
    
    if (!from || !to) {
      alert('Please enter both "From" and "To" locations');
      return;
    }
    
    // If we have a current position, update the location with new route info
    if (currentPosition) {
      updateLocation(currentPosition.lat, currentPosition.lng);
    } else {
      alert('Waiting for GPS location...');
    }
    
    // You could also add a notification that the route was updated
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = 'Route updated successfully!';
    locationForm.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
      notification.remove();
    }, 3000);
  });
  
  // Initialize the map when the page loads
  initMap();
  
  // Handle disconnect
  window.addEventListener('beforeunload', () => {
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
    }
    socket.emit('driver-disconnect', { driverId });
  });
});