require('dotenv').config();

const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* =========================
   MONGODB CONNECTION
========================= */

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB Connected');
    await seedParkingData();
  })
  .catch((err) => {
    console.log('❌ MongoDB Error:', err.message);
  });

/* =========================
   MODELS
========================= */

const parkingSchema = new mongoose.Schema({
  id: String,
  name: String,
  area: String,
  address: String,
  totalSlots: Number,
  occupiedSlots: Number,
  pricePerHour: Number,
  lat: Number,
  lng: Number,
  amenities: [String],
  ownerId: String
});

const reservationSchema = new mongoose.Schema({
  id: String,
  orderId: String,
  paymentId: String,
  locationId: String,
  locationName: String,
  hours: Number,
  vehicleNumber: String,
  driverName: String,
  amount: Number,
  createdAt: String,
  status: String
});

const Parking = mongoose.model('Parking', parkingSchema);
const Reservation = mongoose.model('Reservation', reservationSchema);

/* =========================
   DEFAULT 9 PARKING DATA
========================= */

const defaultParkingLocations = [
  {
    id: 'loc1',
    name: 'Madurai Corporation Multi Level Car Parking',
    area: 'Meenakshi Temple',
    address: 'Near Meenakshi Amman Temple, Madurai - 625001',
    totalSlots: 120,
    occupiedSlots: 67,
    pricePerHour: 20,
    lat: 9.9195,
    lng: 78.1193,
    amenities: ['CCTV', 'Security Guard', 'Covered Parking'],
    ownerId: 'owner1'
  },
  {
    id: 'loc2',
    name: 'Madurai Airport Parking',
    area: 'Airport',
    address: 'Madurai Airport, Avaniyapuram, Madurai',
    totalSlots: 60,
    occupiedSlots: 30,
    pricePerHour: 30,
    lat: 9.8345,
    lng: 78.0934,
    amenities: ['CCTV', '24/7', 'Car Parking'],
    ownerId: 'owner2'
  },
  {
    id: 'loc3',
    name: 'Madurai Railway Junction Parking',
    area: 'Railway Junction',
    address: 'Madurai Railway Junction, Madurai - 625001',
    totalSlots: 60,
    occupiedSlots: 29,
    pricePerHour: 30,
    lat: 9.9196,
    lng: 78.1119,
    amenities: ['CCTV', 'Digital Payment', 'Restrooms'],
    ownerId: 'owner3'
  },
  {
    id: 'loc4',
    name: 'Periyar Bus Stand Basement Parking',
    area: 'Periyar Bus Stand',
    address: 'Periyar Bus Stand, Madurai',
    totalSlots: 100,
    occupiedSlots: 55,
    pricePerHour: 15,
    lat: 9.9178,
    lng: 78.1126,
    amenities: ['Covered Parking', 'Security Guard'],
    ownerId: 'owner4'
  },
  {
    id: 'loc5',
    name: 'Mattuthavani Bus Terminal Parking',
    area: 'Mattuthavani',
    address: 'M.G.R Bus Stand, Mattuthavani, Madurai',
    totalSlots: 90,
    occupiedSlots: 35,
    pricePerHour: 10,
    lat: 9.9539,
    lng: 78.1210,
    amenities: ['Bus Stand Nearby', 'Security Guard'],
    ownerId: 'owner5'
  },
  {
    id: 'loc6',
    name: 'Rajmahal Car Parking',
    area: 'Madurai Bazaar',
    address: 'East Avani Moola Street, Madurai Main',
    totalSlots: 40,
    occupiedSlots: 20,
    pricePerHour: 25,
    lat: 9.9208,
    lng: 78.1210,
    amenities: ['Pay & Park', 'Near Temple'],
    ownerId: 'owner6'
  },
  {
    id: 'loc7',
    name: 'Agrinis Parking Lot',
    area: 'Andalpuram',
    address: 'Andalpuram, Madurai',
    totalSlots: 50,
    occupiedSlots: 20,
    pricePerHour: 20,
    lat: 9.9008,
    lng: 78.1026,
    amenities: ['Car Parking', 'Two Wheeler Parking'],
    ownerId: 'owner7'
  },
  {
    id: 'loc8',
    name: 'Kalavasal Parking',
    area: 'Kalavasal',
    address: 'Kalavasal, Madurai',
    totalSlots: 80,
    occupiedSlots: 27,
    pricePerHour: 80,
    lat: 9.9250,
    lng: 78.1000,
    amenities: ['CCTV', 'Security Guard', 'Digital Payment'],
    ownerId: 'owner8'
  },
  {
    id: 'loc9',
    name: 'Anna Nagar Parking',
    area: 'Anna Nagar',
    address: 'Anna Nagar, Madurai',
    totalSlots: 60,
    occupiedSlots: 15,
    pricePerHour: 25,
    lat: 9.9500,
    lng: 78.1400,
    amenities: ['Covered Parking', 'Digital Payment'],
    ownerId: 'owner9'
  }
];

/* =========================
   SEED DATA
========================= */

async function seedParkingData() {
  for (const parking of defaultParkingLocations) {
    await Parking.updateOne(
      { id: parking.id },
      { $setOnInsert: parking },
      { upsert: true }
    );
  }

  console.log('✅ Default parking data checked/inserted');
}

/* =========================
   HELPER
========================= */

function enrichLocation(loc) {
  const plain = loc.toObject ? loc.toObject() : loc;

  return {
    ...plain,
    availableSlots: plain.totalSlots - plain.occupiedSlots,
    occupancyPercent: Math.round((plain.occupiedSlots / plain.totalSlots) * 100)
  };
}

/* =========================
   PARKING API
========================= */

app.get('/api/parking', async (req, res) => {
  try {
    const { area } = req.query;
    let query = {};

    if (area && area.trim() !== '') {
      const search = new RegExp(area, 'i');

      query = {
        $or: [
          { name: search },
          { area: search },
          { address: search }
        ]
      };
    }

    const locations = await Parking.find(query);
    res.json(locations.map(enrichLocation));
  } catch (error) {
    res.status(500).json({ error: 'Failed to load parking' });
  }
});

app.get('/api/parking/:id', async (req, res) => {
  try {
    const loc = await Parking.findOne({ id: req.params.id });

    if (!loc) {
      return res.status(404).json({ error: 'Parking not found' });
    }

    res.json(enrichLocation(loc));
  } catch (error) {
    res.status(500).json({ error: 'Failed to load parking' });
  }
});

app.post('/api/parking', async (req, res) => {
  try {
    const {
      name,
      area,
      address,
      totalSlots,
      pricePerHour,
      amenities,
      ownerId
    } = req.body;

    if (!name || !area || !address || !totalSlots || !pricePerHour) {
      return res.status(400).json({ error: 'Please fill all required fields' });
    }

    const newLocation = await Parking.create({
      id: 'loc_' + uuidv4().slice(0, 8),
      name,
      area,
      address,
      totalSlots: parseInt(totalSlots),
      occupiedSlots: 0,
      pricePerHour: parseInt(pricePerHour),
      lat: 9.9252 + (Math.random() - 0.5) * 0.1,
      lng: 78.1198 + (Math.random() - 0.5) * 0.1,
      amenities: amenities || [],
      ownerId: ownerId || 'owner1'
    });

    io.emit('parking-updated');

    res.status(201).json({
      success: true,
      location: enrichLocation(newLocation)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add parking' });
  }
});

app.put('/api/parking/:id', async (req, res) => {
  try {
    const loc = await Parking.findOne({ id: req.params.id });

    if (!loc) {
      return res.status(404).json({ error: 'Parking not found' });
    }

    const { totalSlots, occupiedSlots, pricePerHour } = req.body;

    if (totalSlots !== undefined && totalSlots !== '') {
      loc.totalSlots = parseInt(totalSlots);
    }

    if (occupiedSlots !== undefined && occupiedSlots !== '') {
      loc.occupiedSlots = parseInt(occupiedSlots);
    }

    if (pricePerHour !== undefined && pricePerHour !== '') {
      loc.pricePerHour = parseInt(pricePerHour);
    }

    if (loc.occupiedSlots > loc.totalSlots) {
      return res.status(400).json({
        error: 'Occupied slots cannot be more than total slots'
      });
    }

    await loc.save();

    io.emit('parking-updated');

    res.json({
      success: true,
      location: enrichLocation(loc)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update parking' });
  }
});

app.patch('/api/parking/:id/occupancy', async (req, res) => {
  try {
    const loc = await Parking.findOne({ id: req.params.id });

    if (!loc) {
      return res.status(404).json({ error: 'Parking not found' });
    }

    const occupiedSlots = parseInt(req.body.occupiedSlots);

    if (
      isNaN(occupiedSlots) ||
      occupiedSlots < 0 ||
      occupiedSlots > loc.totalSlots
    ) {
      return res.status(400).json({ error: 'Invalid occupied slots' });
    }

    loc.occupiedSlots = occupiedSlots;
    await loc.save();

    io.emit('parking-updated');

    res.json({
      success: true,
      location: enrichLocation(loc)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update occupancy' });
  }
});

app.delete('/api/parking/:id', async (req, res) => {
  try {
    const deleted = await Parking.findOneAndDelete({ id: req.params.id });

    if (!deleted) {
      return res.status(404).json({ error: 'Parking not found' });
    }

    io.emit('parking-updated');

    res.json({
      success: true,
      message: 'Parking deleted'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete parking' });
  }
});

/* =========================
   OWNER API
========================= */

app.get('/api/owner/:ownerId/parking', async (req, res) => {
  try {
    const locations = await Parking.find({
      ownerId: req.params.ownerId
    });

    res.json(locations.map(enrichLocation));
  } catch (error) {
    res.status(500).json({
      error: 'Failed to load owner parking'
    });
  }
});

app.get('/api/owner/:ownerId/reservations', async (req, res) => {
  try {
    const ownerParkings = await Parking.find({
      ownerId: req.params.ownerId
    });

    const parkingIds = ownerParkings.map(p => p.id);

    const reservations = await Reservation.find({
      locationId: { $in: parkingIds }
    }).sort({ _id: -1 });

    res.json(reservations);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to load owner reservations'
    });
  }
});

/* =========================
   PAYMENT + RESERVATION API
========================= */

app.post('/api/payment/create-order', async (req, res) => {
  try {
    const { locationId, hours, vehicleNumber, driverName } = req.body;

    const loc = await Parking.findOne({ id: locationId });

    if (!loc) {
      return res.status(404).json({ error: 'Location not found' });
    }

    const amount = loc.pricePerHour * parseInt(hours);

    res.json({
      id: 'order_' + uuidv4().slice(0, 12),
      amount: amount * 100,
      currency: 'INR',
      locationId,
      hours,
      vehicleNumber,
      driverName
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create order' });
  }
});

app.post('/api/payment/confirm', async (req, res) => {
  try {
    const {
      orderId,
      paymentId,
      locationId,
      hours,
      vehicleNumber,
      driverName
    } = req.body;

    const loc = await Parking.findOne({ id: locationId });

    if (!loc) {
      return res.status(404).json({ error: 'Location not found' });
    }

    if (loc.occupiedSlots >= loc.totalSlots) {
      return res.status(400).json({ error: 'No slots available' });
    }

    loc.occupiedSlots += 1;
    await loc.save();

    const reservation = await Reservation.create({
      id: 'res_' + uuidv4().slice(0, 8),
      orderId,
      paymentId,
      locationId,
      locationName: loc.name,
      hours: parseInt(hours),
      vehicleNumber,
      driverName,
      amount: loc.pricePerHour * parseInt(hours),
      createdAt: new Date().toISOString(),
      status: 'confirmed'
    });

    io.emit('parking-updated');

    res.json({
      success: true,
      reservation
    });
  } catch (error) {
    res.status(500).json({
      error: 'Reservation save failed',
      details: error.message
    });
  }
});

app.get('/api/reservations', async (req, res) => {
  try {
    const allReservations = await Reservation.find().sort({ _id: -1 });
    res.json(allReservations);
  } catch (error) {
    res.status(500).json({
      error: 'Unable to load reservations',
      details: error.message
    });
  }
});

app.delete('/api/reservations/:id', async (req, res) => {
  try {
    const reservation = await Reservation.findOne({
      id: req.params.id
    });

    if (!reservation) {
      return res.status(404).json({
        error: 'Reservation not found'
      });
    }

    const parking = await Parking.findOne({
      id: reservation.locationId
    });

    if (parking) {
      parking.occupiedSlots = Math.max(
        0,
        parking.occupiedSlots - 1
      );

      await parking.save();
    }

    await Reservation.deleteOne({
      id: req.params.id
    });

    io.emit('parking-updated');

    res.json({
      success: true,
      message: 'Reservation cancelled successfully'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to cancel reservation',
      details: error.message
    });
  }
});

/* =========================
   PAGE ROUTES
========================= */

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/owner', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'owner.html'));
});

app.get('/history', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'history.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

/* =========================
   SOCKET.IO
========================= */

io.on('connection', async (socket) => {
  console.log('Browser connected:', socket.id);

  const locations = await Parking.find();
  socket.emit('initial-data', locations.map(enrichLocation));

  socket.on('disconnect', () => {
    console.log('Browser disconnected:', socket.id);
  });
});

/* =========================
   START SERVER
========================= */

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log('');
  console.log('🚗 Smart Parking Madurai is LIVE!');
  console.log(`🌐 Driver Page  → http://localhost:${PORT}`);
  console.log(`🏢 Owner Page   → http://localhost:${PORT}/owner`);
  console.log(`📋 History Page → http://localhost:${PORT}/history`);
  console.log(`📊 Admin Page   → http://localhost:${PORT}/admin`);
  console.log(`📡 API Base     → http://localhost:${PORT}/api`);
});