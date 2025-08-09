const express = require('express');
const router = express.Router();
const passport = require('passport');
const { ensureNotAuthenticated } = require('../middleware/auth');

// Landing page
router.get('/', ensureNotAuthenticated, (req, res) => {
  res.render('index', { title: 'Bus Tracking System' });
});

// User login
router.get('/user/login', ensureNotAuthenticated, (req, res) => {
  res.render('auth/login', { role: 'user', title: 'User Login' });
});

router.post('/user/login', ensureNotAuthenticated, (req, res, next) => {
  passport.authenticate('user-local', (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      req.flash('error', info.message);
      return res.redirect('/user/login');
    }
    req.logIn(user, (err) => {
      if (err) return next(err);
      return res.redirect('/user/dashboard');
    });
  })(req, res, next);
});

// Driver login
router.get('/driver/login', ensureNotAuthenticated, (req, res) => {
  res.render('auth/login', { role: 'driver', title: 'Driver Login' });
});

router.post('/driver/login', ensureNotAuthenticated, (req, res, next) => {
  passport.authenticate('driver-local', (err, driver, info) => {
    if (err) return next(err);
    if (!driver) {
      req.flash('error', info.message);
      return res.redirect('/driver/login');
    }
    req.logIn(driver, (err) => {
      if (err) return next(err);
      return res.redirect('/driver/dashboard');
    });
  })(req, res, next);
});

// Admin login
router.get('/admin/login', ensureNotAuthenticated, (req, res) => {
  res.render('auth/login', { role: 'admin', title: 'Admin Login' });
});

router.post('/admin/login', ensureNotAuthenticated, (req, res, next) => {
  passport.authenticate('admin-local', (err, admin, info) => {
    if (err) return next(err);
    if (!admin) {
      req.flash('error', info.message);
      return res.redirect('/admin/login');
    }
    req.logIn(admin, (err) => {
      if (err) return next(err);
      return res.redirect('/admin/dashboard');
    });
  })(req, res, next);
});

// User signup
router.get('/user/signup', ensureNotAuthenticated, (req, res) => {
  res.render('auth/signup', { role: 'user', title: 'User Signup' });
});

router.post('/user/signup', ensureNotAuthenticated, async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match');
      return res.redirect('/user/signup');
    }
    
    const User = require('../models/User');
    const existingUser = await User.findOne({ email });
    
    if (existingUser) {
      req.flash('error', 'Email already in use');
      return res.redirect('/user/signup');
    }
    
    const newUser = new User({ name, email, password });
    await newUser.save();
    
    req.flash('success', 'Registration successful. Please login.');
    res.redirect('/user/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed');
    res.redirect('/user/signup');
  }
});

// Driver signup
router.get('/driver/signup', ensureNotAuthenticated, (req, res) => {
  res.render('auth/signup', { role: 'driver', title: 'Driver Signup' });
});

router.post('/driver/signup', ensureNotAuthenticated, async (req, res) => {
  try {
    const { name, email, password, confirmPassword, busNumber } = req.body;
    
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match');
      return res.redirect('/driver/signup');
    }
    
    const Driver = require('../models/Driver');
    const existingDriver = await Driver.findOne({ $or: [{ email }, { busNumber }] });
    
    if (existingDriver) {
      req.flash('error', 'Email or bus number already in use');
      return res.redirect('/driver/signup');
    }
    
    const newDriver = new Driver({ name, email, password, busNumber });
    await newDriver.save();
    
    req.flash('success', 'Registration successful. Please login.');
    res.redirect('/driver/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed');
    res.redirect('/driver/signup');
  }
});

// Replace any existing logout route with this
router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.flash('success', 'You have been logged out successfully');
    res.redirect('/');
  });
});
module.exports = router;