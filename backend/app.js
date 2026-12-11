const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// Configuration CORS stricte (Section 10.6)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: function (origin, callback) {
      // Autoriser les requêtes sans origin (Postman, curl, mobile apps) ou les origines autorisées
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origine non autorisée par CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());

// Assurer la connexion MongoDB à chaque requête (indispensable pour Vercel Serverless)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('Erreur de connexion MongoDB:', error);
    res.status(500).json({ message: 'Erreur de connexion à la base de données' });
  }
});

// Route de test / santé
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'API Attendance App opérationnelle et connectée à MongoDB Atlas',
    timestamp: new Date().toISOString(),
  });
});

// Ici on ajoutera nos routes API à l'étape suivante...

// Middleware de gestion des routes inexistantes (404)
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);
const courseRoutes = require('./routes/courseRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const statisticsRoutes = require('./routes/statisticsRoutes');

app.use('/api/courses', courseRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/statistics', statisticsRoutes);

// Middleware global de gestion des erreurs
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Erreur interne du serveur',
  });
});

module.exports = app;