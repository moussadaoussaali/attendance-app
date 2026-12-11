const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protéger une route : vérifier que l'utilisateur est authentifié
const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res
        .status(401)
        .json({ message: 'Accès refusé : jeton d’authentification manquant' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res
        .status(401)
        .json({ message: 'Utilisateur associé au jeton introuvable' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expirée, veuillez vous reconnecter' });
    }
    return res.status(401).json({ message: 'Jeton d’authentification invalide' });
  }
};

// Restreindre l'accès selon le rôle (ex: authorize('teacher'))
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Accès interdit : vous n’avez pas les autorisations nécessaires',
      });
    }
    next();
  };
};

module.exports = { protect, authorize };