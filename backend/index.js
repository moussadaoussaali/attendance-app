require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// En local : on démarre le serveur avec app.listen()
// Sur Vercel : le fichier est importé comme fonction serverless, donc app.listen() n'est pas exécuté
if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Serveur démarré sur http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Impossible de démarrer le serveur :', err.message);
      process.exit(1);
    });
}

module.exports = app;