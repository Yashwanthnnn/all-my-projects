const express = require('express');
const router = express.Router();
const { ensureAuthenticated, ensureUser } = require('../middleware/auth');

// User dashboard
router.get('/dashboard', ensureAuthenticated, ensureUser, async (req, res) => {
  try {
    const Bus = require('../models/Bus');
    const activeBuses = await Bus.find({ isActive: true });
    
    res.render('user/dashboard', {
      title: 'User Dashboard',
      buses: activeBuses,
      user: req.user
    });
  } catch (err) {
    console.error(err);
    res.redirect('/user/dashboard');
  }
});

// Update bus pass
router.post('/update-pass', ensureAuthenticated, ensureUser, async (req, res) => {
  try {
    const User = require('../models/User');
    const { busPass } = req.body;
    
    await User.findByIdAndUpdate(req.user.id, { busPass });
    req.flash('success', 'Bus pass updated successfully');
    res.redirect('/user/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to update bus pass');
    res.redirect('/user/dashboard');
  }
});

module.exports = router;