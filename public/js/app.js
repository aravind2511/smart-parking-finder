let parkings = [];
let selectedLocation = null;
let hours = 1;

async function loadParking(area = '') {
  const response = await fetch(`/api/parking?area=${area}`);
  parkings = await response.json();

  const grid = document.getElementById('parkingGrid');
  const resultsCount = document.getElementById('resultsCount');
  const statTotal = document.getElementById('statTotal');
  const statAvailable = document.getElementById('statAvailable');

  if (!grid) return;

  grid.innerHTML = '';

  let totalAvailable = 0;

  parkings.forEach(location => {
    totalAvailable += location.availableSlots;

    let badgeClass = '';

    if (location.availableSlots <= 0) {
      badgeClass = 'zero';
    } else if (location.availableSlots <= 10) {
      badgeClass = 'low';
    }

    grid.innerHTML += `
      <div class="parking-card">
        <div class="card-top">
          <h3 class="card-name">${location.name}</h3>
          <span class="avail-badge ${badgeClass}">
            ${location.availableSlots} Slots
          </span>
        </div>

        <p class="card-address">${location.address}</p>
        <p>Area: ${location.area}</p>

        <div class="occ-bar-wrap">
          <div class="occ-labels">
            <span>Occupied</span>
            <span>${location.occupancyPercent}%</span>
          </div>

          <div class="occ-bar-bg">
            <div
              class="occ-bar-fill"
              style="width:${location.occupancyPercent}%">
            </div>
          </div>
        </div>

        <p class="card-price">
          ₹${location.pricePerHour}
          <small>/hour</small>
        </p>

        <div class="amenities">
          ${location.amenities.map(item => `
            <span class="amenity-tag">${item}</span>
          `).join('')}
        </div>

        <div class="card-footer">
          <button
            class="btn-reserve"
            onclick="reserveParking('${location.id}')"
            ${location.availableSlots <= 0 ? 'disabled' : ''}
          >
            ${location.availableSlots <= 0 ? 'Full' : 'Reserve'}
          </button>

          <button
            class="btn-reserve"
            onclick="openMap(${location.lat}, ${location.lng})"
          >
            Map
          </button>
        </div>
      </div>
    `;
  });

  if (resultsCount) resultsCount.textContent = `${parkings.length} Locations`;
  if (statTotal) statTotal.textContent = parkings.length;
  if (statAvailable) statAvailable.textContent = totalAvailable;
}

function searchParking() {
  const searchText = document.getElementById('searchInput').value;
  loadParking(searchText);
}

function filterByArea(area) {
  document.getElementById('searchInput').value = area;
  loadParking(area);
}

function reserveParking(locationId) {
  selectedLocation = parkings.find(p => p.id === locationId);

  if (!selectedLocation) return;

  hours = 1;

  document.getElementById('reserveModal').style.display = 'flex';
  document.getElementById('hoursDisplay').textContent = hours;

  document.getElementById('driverName').value = '';
  document.getElementById('vehicleNumber').value = '';

  document.getElementById('modalLocationInfo').innerHTML = `
    <strong>${selectedLocation.name}</strong><br>
    ${selectedLocation.address}<br>
    Available Slots: ${selectedLocation.availableSlots}
  `;

  document.getElementById('totalAmount').textContent =
    `₹${selectedLocation.pricePerHour}`;
}

function closeModal() {
  document.getElementById('reserveModal').style.display = 'none';
}

function changeHours(change) {
  hours += change;

  if (hours < 1) hours = 1;
  if (hours > 12) hours = 12;

  document.getElementById('hoursDisplay').textContent = hours;

  if (selectedLocation) {
    document.getElementById('totalAmount').textContent =
      `₹${selectedLocation.pricePerHour * hours}`;
  }
}

async function proceedToPayment() {
  const driverName = document.getElementById('driverName').value;
  const vehicleNumber = document.getElementById('vehicleNumber').value;

  if (!driverName || !vehicleNumber) {
    alert('Please enter name and vehicle number');
    return;
  }

  const orderResponse = await fetch('/api/payment/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      locationId: selectedLocation.id,
      hours,
      vehicleNumber,
      driverName
    })
  });

  const order = await orderResponse.json();

  const confirmResponse = await fetch('/api/payment/confirm', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      orderId: order.id,
      paymentId: 'PAY_DEMO_' + Date.now(),
      locationId: selectedLocation.id,
      hours,
      vehicleNumber,
      driverName
    })
  });

  const result = await confirmResponse.json();

  if (result.success) {
    closeModal();

    setTimeout(() => {
      showTicket(result.reservation);
    }, 300);

    loadParking();
  } else {
    alert(result.error || 'Reservation Failed');
  }
}

function showSuccess(reservation) {
  const successModal = document.getElementById('successModal');
  const successDetails = document.getElementById('successDetails');

  if (!successModal || !successDetails) return;

  successModal.style.display = 'flex';

  successDetails.innerHTML = `
    <div><strong>Reservation:</strong> ${reservation.id}</div>
    <div><strong>Parking:</strong> ${reservation.locationName}</div>
    <div><strong>Name:</strong> ${reservation.driverName}</div>
    <div><strong>Vehicle:</strong> ${reservation.vehicleNumber}</div>
    <div><strong>Hours:</strong> ${reservation.hours}</div>
    <div><strong>Amount:</strong> ₹${reservation.amount}</div>
  `;
}

function closeSuccessModal() {
  const successModal = document.getElementById('successModal');

  if (successModal) {
    successModal.style.display = 'none';
  }
}

function showTicket(reservation) {
  const modal = document.getElementById('ticketModal');
  const qr = document.getElementById('qrcode');
  const info = document.getElementById('ticketInfo');

  if (!modal || !qr || !info) {
    console.error('Ticket modal elements missing');
    showSuccess(reservation);
    return;
  }

  if (typeof QRCode === 'undefined') {
    console.error('QRCode library not loaded');
    showSuccess(reservation);
    return;
  }

  qr.innerHTML = '';

  // QR stores only the reservation ID to avoid QR code length overflow
  const qrData = reservation.id;

  new QRCode(qr, {
    text: qrData,
    width: 140,
    height: 140,
    correctLevel: QRCode.CorrectLevel.L
  });

  info.innerHTML = `
    <p><strong>Reservation ID:</strong> ${reservation.id}</p>
    <p><strong>Parking:</strong> ${reservation.locationName}</p>
    <p><strong>Driver:</strong> ${reservation.driverName}</p>
    <p><strong>Vehicle:</strong> ${reservation.vehicleNumber}</p>
    <p><strong>Hours:</strong> ${reservation.hours}</p>
    <p><strong>Amount:</strong> ₹${reservation.amount}</p>
    <p><strong>Status:</strong> ${reservation.status}</p>
  `;

  modal.style.display = 'flex';
}

function closeTicket() {
  const modal = document.getElementById('ticketModal');

  if (modal) {
    modal.style.display = 'none';
  }
}

function openMap(lat, lng) {
  window.open(
    `https://www.google.com/maps?q=${lat},${lng}`,
    '_blank'
  );
}

const socket = io();

socket.on('parking-updated', () => {
  loadParking();
});

loadParking();
function downloadTicket() {

  const ticket =
    document.querySelector('.ticket-card');

  if (!ticket) {
    alert('Ticket not found');
    return;
  }

  html2canvas(ticket, {
    backgroundColor: null,
    scale: 2
  }).then(canvas => {

    const link =
      document.createElement('a');

    link.download =
      `parking-ticket-${Date.now()}.png`;

    link.href =
      canvas.toDataURL('image/png');

    link.click();
  });
}