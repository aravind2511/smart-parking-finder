async function loadHistory() {

  const res = await fetch('/api/reservations');
  const reservations = await res.json();

  const list = document.getElementById('historyList');

  if (!list) return;

  if (reservations.length === 0) {

    list.innerHTML = `
      <p style="color:white">
        No reservations yet.
      </p>
    `;

    return;
  }

  list.innerHTML = '';

  reservations.forEach(item => {

    list.innerHTML += `
      <div class="parking-card">

        <h3>${item.locationName}</h3>

        <p>
          <strong>Reservation ID:</strong>
          ${item.id}
        </p>

        <p>
          <strong>Name:</strong>
          ${item.driverName}
        </p>

        <p>
          <strong>Vehicle:</strong>
          ${item.vehicleNumber}
        </p>

        <p>
          <strong>Hours:</strong>
          ${item.hours}
        </p>

        <p>
          <strong>Amount:</strong>
          ₹${item.amount}
        </p>

        <p>
          <strong>Status:</strong>
          ${item.status}
        </p>

        <p>
          <strong>Date:</strong>
          ${new Date(item.createdAt).toLocaleString()}
        </p>

        <div class="card-footer">

          <button
            class="btn-reserve"
            onclick="cancelReservation('${item.id}')">

            Cancel Booking

          </button>

        </div>

      </div>
    `;
  });
}

async function cancelReservation(id) {

  const ok = confirm(
    'Are you sure you want to cancel this booking?'
  );

  if (!ok) return;

  try {

    const res = await fetch(
      `/api/reservations/${id}`,
      {
        method: 'DELETE'
      }
    );

    const result = await res.json();

    if (result.success) {

      alert(
        'Reservation cancelled successfully'
      );

      loadHistory();

    } else {

      alert(
        result.error || 'Cancel failed'
      );

    }

  } catch (error) {

    console.error(error);

    alert(
      'Unable to cancel reservation'
    );

  }
}

loadHistory();