let selectedRole = 'admin';

const owners = [
  {
    ownerId: 'owner1',
    name: 'Meenakshi Temple Parking Owner',
    email: 'meenakshi@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner2',
    name: 'Madurai Airport Parking Owner',
    email: 'airport@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner3',
    name: 'Railway Junction Parking Owner',
    email: 'railway@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner4',
    name: 'Periyar Bus Stand Parking Owner',
    email: 'periyar@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner5',
    name: 'Mattuthavani Parking Owner',
    email: 'mattuthavani@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner6',
    name: 'Rajmahal Parking Owner',
    email: 'rajmahal@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner7',
    name: 'Agrinis Parking Owner',
    email: 'agrinis@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner8',
    name: 'Kalavasal Parking Owner',
    email: 'kalavasal@parking.com',
    password: '12345'
  },
  {
    ownerId: 'owner9',
    name: 'Anna Nagar Parking Owner',
    email: 'annanagar@parking.com',
    password: '12345'
  }
];

function setRole(role) {
  selectedRole = role;

  document.querySelectorAll('.role').forEach(btn => {
    btn.classList.remove('active');
  });

  event.target.classList.add('active');

  const msg = document.getElementById('loginMsg');
  if (msg) msg.textContent = '';
}

function loginUser() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const msg = document.getElementById('loginMsg');

  msg.textContent = '';

  /* =========================
     ADMIN LOGIN
  ========================= */

  if (selectedRole === 'admin') {

    if (
      email === 'admin@parking.com' &&
      password === 'admin123'
    ) {

      localStorage.setItem('role', 'admin');

      localStorage.removeItem('ownerId');
      localStorage.removeItem('ownerName');

      window.location.href = '/admin';

    } else {

      msg.textContent = 'Invalid admin login';

    }

    return;
  }

  /* =========================
     OWNER LOGIN
  ========================= */

  if (selectedRole === 'owner') {

    const owner = owners.find(item =>
      item.email === email &&
      item.password === password
    );

    if (owner) {

      localStorage.setItem('role', 'owner');
      localStorage.setItem('ownerId', owner.ownerId);
      localStorage.setItem('ownerName', owner.name);

      window.location.href = '/owner';

    } else {

      msg.textContent = 'Invalid owner login';

    }

    return;
  }

  /* =========================
     DRIVER LOGIN
  ========================= */

  if (selectedRole === 'driver') {

    if (email && password) {

      localStorage.setItem('role', 'driver');

      localStorage.removeItem('ownerId');
      localStorage.removeItem('ownerName');

      window.location.href = '/';

    } else {

      msg.textContent = 'Enter email and password';

    }
  }
}