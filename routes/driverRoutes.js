const express = require('express');
const router = express.Router();
const { ensureAuthenticated, ensureDriver } = require('../middleware/auth');

// Driver dashboard
router.get('/dashboard', ensureAuthenticated, ensureDriver, async (req, res) => {
  try {
    const Bus = require('../models/Bus');
    const bus = await Bus.findOne({ busNumber: req.user.busNumber });
    
    res.render('driver/dashboard', {
      title: 'Driver Dashboard',
      bus,
      driver: req.user
    });
  } catch (err) {
    console.error(err);
    res.redirect('/driver/dashboard');
  }
});

module.exports = router;