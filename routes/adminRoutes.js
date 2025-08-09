const express = require('express');
const router = express.Router();
const { ensureAuthenticated, ensureAdmin } = require('../middleware/auth');

// Admin dashboard
router.get('/dashboard', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const User = require('../models/User');
    const Driver = require('../models/Driver');
    
    const users = await User.find();
    const drivers = await Driver.find();
    
    res.render('admin/dashboard', {
      title: 'Admin Dashboard',
      users,
      drivers
    });
  } catch (err) {
    console.error(err);
    res.redirect('/admin/dashboard');
  }
});

// Delete user
router.post('/delete-user/:id', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const User = require('../models/User');
    await User.findByIdAndDelete(req.params.id);
    req.flash('success', 'User deleted successfully');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to delete user');
    res.redirect('/admin/dashboard');
  }
});

// Delete driver
router.post('/delete-driver/:id', ensureAuthenticated, ensureAdmin, async (req, res) => {
  try {
    const Driver = require('../models/Driver');
    const Bus = require('../models/Bus');
    
    const driver = await Driver.findById(req.params.id);
    if (driver) {
      await Bus.deleteOne({ busNumber: driver.busNumber });
    }
    
    await Driver.findByIdAndDelete(req.params.id);
    req.flash('success', 'Driver deleted successfully');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to delete driver');
    res.redirect('/admin/dashboard');
  }
});

module.exports = router;