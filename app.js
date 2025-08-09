require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');
const flash = require('connect-flash');
const socketio = require('socket.io');
const http = require('http');
const path = require('path');

// Import models
const User = require('./models/User');
const Driver = require('./models/Driver');
const Admin = require('./models/Admin');
const Bus = require('./models/Bus');

// Initialize app
const app = express();
const server = http.createServer(app);
const io = socketio(server);

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000
})
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { 
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true
  }
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// Global variables for views
app.use((req, res, next) => {
  res.locals.messages = req.flash();
  res.locals.currentUser = req.user;
  res.locals.currentPath = req.path;
  next();
});

// Passport Configuration
// User Strategy
passport.use('user-local', new LocalStrategy({
  usernameField: 'email'
}, async (email, password, done) => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }
    
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }
    
    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

// Driver Strategy
passport.use('driver-local', new LocalStrategy({
  usernameField: 'email'
}, async (email, password, done) => {
  try {
    const driver = await Driver.findOne({ email });
    if (!driver) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }
    
    const isMatch = await driver.comparePassword(password);
    if (!isMatch) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }
    
    return done(null, driver);
  } catch (err) {
    return done(err);
  }
}));

// Admin Strategy
passport.use('admin-local', new LocalStrategy({
  usernameField: 'email'
}, async (email, password, done) => {
  try {
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }
    
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return done(null, false, { message: 'Incorrect email or password.' });
    }
    
    return done(null, admin);
  } catch (err) {
    return done(err);
  }
}));

// Serialization
passport.serializeUser((user, done) => {
  done(null, { 
    id: user.id, 
    type: user.role,
    name: user.name,
    email: user.email,
    role: user.role
  });
});

// Deserialization
passport.deserializeUser(async (obj, done) => {
  try {
    let user;
    switch (obj.type) {
      case 'user':
        user = await User.findById(obj.id);
        break;
      case 'driver':
        user = await Driver.findById(obj.id);
        break;
      case 'admin':
        user = await Admin.findById(obj.id);
        break;
    }
    done(null, user);
  } catch (err) {
    done(err);
  }
});

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/', require('./routes/authRoutes'));
app.use('/admin', require('./routes/adminRoutes'));
app.use('/driver', require('./routes/driverRoutes'));
app.use('/user', require('./routes/userRoutes'));

// API Routes
app.get('/api/buses/active', async (req, res) => {
  try {
    const buses = await Bus.find({ isActive: true });
    res.json(buses);
  } catch (err) {
    console.error('Error fetching active buses:', err);
    res.status(500).json({ error: 'Failed to fetch active buses' });
  }
});
// Add these before your error handlers

// Get all buses
// Get all buses
app.get('/api/buses', async (req, res) => {
  try {
    const buses = await Bus.find();
    res.json(buses);
  } catch (err) {
    console.error('Error fetching buses:', err);
    res.status(500).json({ error: 'Failed to fetch buses' });
  }
});

// Search buses by route
app.get('/api/buses/search', async (req, res) => {
  try {
    const { from, to } = req.query;
    const buses = await Bus.find({
      from: new RegExp(from, 'i'),
      to: new RegExp(to, 'i')
    });
    res.json(buses);
  } catch (err) {
    console.error('Error searching buses:', err);
    res.status(500).json({ error: 'Failed to search buses' });
  }
});

// Logout route
// Update the logout route
app.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.flash('success', 'You have been logged out successfully');
    res.redirect('/');
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).render('error', {
    title: 'Error',
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Not Found',
    message: 'Page not found'
  });
});

// Socket.io Real-time Updates
const activeDrivers = new Map();

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Driver location updates
  socket.on('driver-location-update', async (data) => {
    try {
      const { driverId, busNumber, lat, lng, from, to } = data;
      
      const bus = await Bus.findOneAndUpdate(
        { busNumber },
        { 
          location: { 
            type: 'Point', 
            coordinates: [lng, lat] 
          },
          from,
          to,
          lastUpdated: new Date(),
          isActive: true
        },
        { upsert: true, new: true }
      );

      activeDrivers.set(driverId, socket.id);
      
      io.emit('bus-location-update', {
        busNumber,
        lat,
        lng,
        from,
        to,
        lastUpdated: bus.lastUpdated
      });
    } catch (err) {
      console.error('Error updating bus location:', err);
    }
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    console.log('Client disconnected:', socket.id);
    
    for (const [driverId, socketId] of activeDrivers.entries()) {
      if (socketId === socket.id) {
        try {
          const driver = await Driver.findById(driverId);
          if (driver && driver.busNumber) {
            await Bus.findOneAndUpdate(
              { busNumber: driver.busNumber },
              { isActive: false }
            );
            io.emit('bus-offline', { busNumber: driver.busNumber });
          }
        } catch (err) {
          console.error('Error handling driver disconnect:', err);
        } finally {
          activeDrivers.delete(driverId);
        }
        break;
      }
    }
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Handle shutdown gracefully
process.on('SIGINT', () => {
  console.log('\nServer is shutting down...');
  server.close(() => {
    mongoose.connection.close(false, () => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
});