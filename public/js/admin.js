if (localStorage.getItem('role') !== 'admin') {
  window.location.href = '/login';
}

let currentParking = [];

function logout() {
  localStorage.removeItem('role');
  window.location.href = '/login';
}

async function loadAdminDashboard() {
  try {

    const parkingRes = await fetch('/api/parking');
    const parkingData = await parkingRes.json();

    currentParking = parkingData;

    const reservationRes = await fetch('/api/reservations');
    const reservations = await reservationRes.json();

    let totalSlots = 0;
    let freeSlots = 0;
    let revenue = 0;

    parkingData.forEach(location => {
      totalSlots += location.totalSlots;
      freeSlots += location.availableSlots;
    });

    reservations.forEach(reservation => {
      revenue += reservation.amount;
    });

    document.getElementById('totalLocations').textContent =
      parkingData.length;

    document.getElementById('totalSlots').textContent =
      totalSlots;

    document.getElementById('freeSlots').textContent =
      freeSlots;

    document.getElementById('totalRevenue').textContent =
      `₹${revenue}`;

    renderParkingCards(parkingData);
    renderReservations(reservations);

  } catch (error) {
    console.error(error);
  }
}

function renderParkingCards(parkingData) {

  const adminList =
    document.getElementById('adminList');

  if (!adminList) return;

  adminList.innerHTML = '';

  parkingData.forEach(location => {

    adminList.innerHTML += `
      <div class="parking-card">

        <div class="card-top">
          <h3 class="card-name">
            ${location.name}
          </h3>

          <span class="avail-badge">
            ${location.availableSlots} Free
          </span>
        </div>

        <p class="card-address">
          ${location.address}
        </p>

        <p>
          <strong>Area:</strong>
          ${location.area}
        </p>

        <p>
          <strong>Total Slots:</strong>
          ${location.totalSlots}
        </p>

        <p>
          <strong>Occupied:</strong>
          ${location.occupiedSlots}
        </p>

        <p>
          <strong>Available:</strong>
          ${location.availableSlots}
        </p>

        <p>
          <strong>Price:</strong>
          ₹${location.pricePerHour}/hour
        </p>

        <p>
          <strong>Occupancy:</strong>
          ${location.occupancyPercent}%
        </p>

        <div class="card-footer">

          <button
            class="btn-reserve"
            onclick="editParking('${location.id}')">
            Edit
          </button>

          <button
            class="btn-reserve"
            onclick="openMap(${location.lat}, ${location.lng})">
            Map
          </button>

          <button
            class="btn-reserve"
            onclick="deleteParking('${location.id}')">
            Delete
          </button>

        </div>

      </div>
    `;
  });
}

function renderReservations(reservations) {

  const container =
    document.getElementById('reservationList');

  if (!container) return;

  container.innerHTML = '';

  if (reservations.length === 0) {

    container.innerHTML = `
      <p style="color:white">
        No reservations found
      </p>
    `;

    return;
  }

  reservations
    .slice(0, 10)
    .forEach(res => {

      container.innerHTML += `
        <div class="reservation-card">

          <h3>${res.locationName}</h3>

          <p>
            <strong>Driver:</strong>
            ${res.driverName}
          </p>

          <p>
            <strong>Vehicle:</strong>
            ${res.vehicleNumber}
          </p>

          <p>
            <strong>Hours:</strong>
            ${res.hours}
          </p>

          <p>
            <strong>Amount:</strong>
            ₹${res.amount}
          </p>

          <p>
            <strong>Status:</strong>
            ${res.status}
          </p>

        </div>
      `;
    });
}

async function editParking(id) {

  const location =
    currentParking.find(item => item.id === id);

  if (!location) return;

  const totalSlots =
    prompt('Enter total slots', location.totalSlots);

  if (totalSlots === null) return;

  const occupiedSlots =
    prompt('Enter occupied slots', location.occupiedSlots);

  if (occupiedSlots === null) return;

  const pricePerHour =
    prompt('Enter price per hour', location.pricePerHour);

  if (pricePerHour === null) return;

  const res = await fetch(`/api/parking/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      totalSlots,
      occupiedSlots,
      pricePerHour
    })
  });

  const result = await res.json();

  if (result.success) {
    alert('Parking updated successfully');
    loadAdminDashboard();
  } else {
    alert(result.error || 'Update failed');
  }
}

async function deleteParking(id) {

  const confirmDelete =
    confirm('Delete this parking?');

  if (!confirmDelete) return;

  const res = await fetch(`/api/parking/${id}`, {
    method: 'DELETE'
  });

  const result = await res.json();

  if (result.success) {
    alert('Parking deleted successfully');
    loadAdminDashboard();
  } else {
    alert(result.error || 'Delete failed');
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
  loadAdminDashboard();
});

loadAdminDashboard();