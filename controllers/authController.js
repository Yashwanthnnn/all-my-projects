const User = require('../models/User');
const Driver = require('../models/Driver');
const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');

exports.getUserLogin = (req, res) => {
  res.render('auth/login', { role: 'user', title: 'User Login' });
};

exports.postUserLogin = (req, res, next) => {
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
};

exports.getUserSignup = (req, res) => {
  res.render('auth/signup', { role: 'user', title: 'User Signup' });
};

exports.postUserSignup = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match');
      return res.redirect('/user/signup');
    }
    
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
};

// Similar controller methods for driver and admin
// ...

module.exports = exports;