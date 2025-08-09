const Bus = require('../models/Bus');

exports.getDashboard = async (req, res) => {
  try {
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
};

module.exports = exports;