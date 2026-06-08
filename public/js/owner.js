if (localStorage.getItem('role') !== 'owner') {
  window.location.href = '/login';
}

const ownerId = localStorage.getItem('ownerId') || 'owner1';
const ownerName = localStorage.getItem('ownerName') || 'Parking Owner';

let allLocations = [];

function logout() {
  localStorage.removeItem('role');
  localStorage.removeItem('ownerId');
  localStorage.removeItem('ownerName');
  window.location.href = '/login';
}

async function loadOwnerLocations() {
  const res = await fetch(`/api/owner/${ownerId}/parking`);
  allLocations = await res.json();

  const select = document.getElementById('updateLocationId');
  const list = document.getElementById('ownerLocationsList');
  const ownerLocations = document.getElementById('ownerLocations');
  const ownerFreeSlots = document.getElementById('ownerFreeSlots');

  if (select) {
    select.innerHTML = `<option value="">Choose a location...</option>`;
  }

  if (list) {
    list.innerHTML = '';
  }

  let totalFree = 0;

  allLocations.forEach(loc => {
    totalFree += loc.availableSlots;

    if (select) {
      select.innerHTML += `
        <option value="${loc.id}">
          ${loc.name}
        </option>
      `;
    }

    if (list) {
      list.innerHTML += `
        <div class="parking-card">
          <div class="card-top">
            <h3 class="card-name">${loc.name}</h3>
            <span class="avail-badge">${loc.availableSlots} Free</span>
          </div>

          <p class="card-address">${loc.address}</p>
          <p><strong>Area:</strong> ${loc.area}</p>
          <p><strong>Total Slots:</strong> ${loc.totalSlots}</p>
          <p><strong>Occupied:</strong> ${loc.occupiedSlots}</p>
          <p><strong>Available:</strong> ${loc.availableSlots}</p>
          <p><strong>Price:</strong> ₹${loc.pricePerHour}/hour</p>
          <p><strong>Owner:</strong> ${ownerName}</p>

          <div class="card-footer">
            <button
              class="btn-reserve"
              onclick="editOwnerParking('${loc.id}')">
              Edit
            </button>

            <button
              class="btn-reserve"
              onclick="deleteOwnerParking('${loc.id}')">
              Delete
            </button>
          </div>
        </div>
      `;
    }
  });

  if (ownerLocations) {
    ownerLocations.textContent = allLocations.length;
  }

  if (ownerFreeSlots) {
    ownerFreeSlots.textContent = totalFree;
  }

  if (list && allLocations.length === 0) {
    list.innerHTML = `
      <p style="color:white">
        No parking locations found. Add your first parking space.
      </p>
    `;
  }
}

async function loadOwnerReservations() {
  const res = await fetch(`/api/owner/${ownerId}/reservations`);
  const reservations = await res.json();

  const list = document.getElementById('ownerReservationsList');
  const bookingCount = document.getElementById('ownerBookings');
  const revenueBox = document.getElementById('ownerRevenue');
  const todayRevenueBox = document.getElementById('todayRevenue');
  const totalRevenueBox = document.getElementById('totalRevenue');

  if (!list) return;

  let totalRevenue = 0;
  let todayRevenue = 0;

  const today = new Date().toDateString();

  reservations.forEach(item => {
    totalRevenue += item.amount;

    const bookingDate = new Date(item.createdAt).toDateString();

    if (bookingDate === today) {
      todayRevenue += item.amount;
    }
  });

  if (bookingCount) bookingCount.textContent = reservations.length;
  if (revenueBox) revenueBox.textContent = `₹${totalRevenue}`;
  if (todayRevenueBox) todayRevenueBox.textContent = `₹${todayRevenue}`;
  if (totalRevenueBox) totalRevenueBox.textContent = `₹${totalRevenue}`;

  list.innerHTML = '';

  if (reservations.length === 0) {
    list.innerHTML = `
      <p style="color:white">
        No bookings yet.
      </p>
    `;
    return;
  }

  reservations.forEach(item => {
    list.innerHTML += `
      <div class="reservation-card">
        <h3>${item.locationName}</h3>
        <p><strong>Driver:</strong> ${item.driverName}</p>
        <p><strong>Vehicle:</strong> ${item.vehicleNumber}</p>
        <p><strong>Hours:</strong> ${item.hours}</p>
        <p><strong>Amount:</strong> ₹${item.amount}</p>
        <p><strong>Status:</strong> ${item.status}</p>
        <p><strong>Date:</strong> ${new Date(item.createdAt).toLocaleString()}</p>
      </div>
    `;
  });
}

function onSelectLocation() {
  const id = document.getElementById('updateLocationId').value;
  const loc = allLocations.find(item => item.id === id);

  if (!loc) return;

  document.getElementById('occupancyPanel').style.display = 'block';
  document.getElementById('occTotal').textContent = loc.totalSlots;
  document.getElementById('occCurrent').textContent = loc.occupiedSlots;
  document.getElementById('occAvail').textContent = loc.availableSlots;
  document.getElementById('newOccupied').value = loc.occupiedSlots;
}

async function updateOccupancy() {
  const id = document.getElementById('updateLocationId').value;
  const occupiedSlots = document.getElementById('newOccupied').value;

  if (!id) {
    alert('Please select parking');
    return;
  }

  const res = await fetch(`/api/parking/${id}/occupancy`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ occupiedSlots })
  });

  const result = await res.json();

  if (result.success) {
    alert('Live slots updated!');
    loadOwnerLocations();
    loadOwnerReservations();
  } else {
    alert(result.error || 'Update failed');
  }
}

async function addParkingLocation() {
  const amenities = [];

  document.querySelectorAll('.amenity-check:checked').forEach(box => {
    amenities.push(box.value);
  });

  const data = {
    name: document.getElementById('ownerName').value,
    area: document.getElementById('ownerArea').value,
    address: document.getElementById('ownerAddress').value,
    totalSlots: document.getElementById('ownerSlots').value,
    pricePerHour: document.getElementById('ownerPrice').value,
    amenities: amenities,
    ownerId: ownerId
  };

  if (!data.name || !data.area || !data.address || !data.totalSlots || !data.pricePerHour) {
    alert('Please fill all required fields');
    return;
  }

  const res = await fetch('/api/parking', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });

  const result = await res.json();

  if (!res.ok) {
    alert(result.error || 'Something went wrong');
    return;
  }

  alert('Parking added successfully!');

  document.getElementById('ownerName').value = '';
  document.getElementById('ownerArea').value = '';
  document.getElementById('ownerAddress').value = '';
  document.getElementById('ownerSlots').value = '';
  document.getElementById('ownerPrice').value = '';

  document.querySelectorAll('.amenity-check').forEach(box => {
    box.checked = false;
  });

  loadOwnerLocations();
  loadOwnerReservations();
}

async function editOwnerParking(id) {
  const location = allLocations.find(item => item.id === id);

  if (!location) {
    alert('Parking not found');
    return;
  }

  const totalSlots = prompt('Enter total slots', location.totalSlots);
  if (totalSlots === null) return;

  const occupiedSlots = prompt('Enter occupied slots', location.occupiedSlots);
  if (occupiedSlots === null) return;

  const pricePerHour = prompt('Enter price per hour', location.pricePerHour);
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
    loadOwnerLocations();
    loadOwnerReservations();
  } else {
    alert(result.error || 'Update failed');
  }
}

async function deleteOwnerParking(id) {
  const ok = confirm('Are you sure you want to delete this parking?');

  if (!ok) return;

  const res = await fetch(`/api/parking/${id}`, {
    method: 'DELETE'
  });

  const result = await res.json();

  if (result.success) {
    alert('Parking deleted successfully');
    loadOwnerLocations();
    loadOwnerReservations();
  } else {
    alert(result.error || 'Delete failed');
  }
}

const socket = io();

socket.on('parking-updated', () => {
  loadOwnerLocations();
  loadOwnerReservations();
});

loadOwnerLocations();
loadOwnerReservations();