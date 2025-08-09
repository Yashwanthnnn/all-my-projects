module.exports = {
  ensureAuthenticated: (req, res, next) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.redirect('/');
  },
  
  ensureNotAuthenticated: (req, res, next) => {
    if (req.isAuthenticated()) {
      return res.redirect(`/${req.user.role}/dashboard`);
    }
    next();
  },
  
  ensureAdmin: (req, res, next) => {
    if (req.user.role === 'admin') {
      return next();
    }
    res.redirect('/');
  },
  
  ensureDriver: (req, res, next) => {
    if (req.user.role === 'driver') {
      return next();
    }
    res.redirect('/');
  },
  
  ensureUser: (req, res, next) => {
    if (req.user.role === 'user') {
      return next();
    }
    res.redirect('/');
  }
};