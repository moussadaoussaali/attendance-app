require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

const seedTeachers = async () => {
  try {
    await connectDB();

    const teachers = [
      {
        name: 'Prof. Ahmed Bennani',
        email: 'prof.web@ecole.com',
        password: 'ProfPassword2026',
        role: 'teacher',
      },
      {
        name: 'Prof. Salma Idrissi',
        email: 'prof.java@ecole.com',
        password: 'ProfPassword2026',
        role: 'teacher',
      },
    ];

    for (const t of teachers) {
      const existing = await User.findOne({ email: t.email });
      if (!existing) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(t.password, salt);
        await User.create({
          name: t.name,
          email: t.email,
          password: hashedPassword,
          role: 'teacher',
        });
        console.log(`Compte enseignant créé : ${t.email}`);
      } else {
        console.log(`Compte enseignant déjà existant : ${t.email}`);
      }
    }

    console.log('Seed terminé avec succès.');
    process.exit(0);
  } catch (error) {
    console.error('Erreur seed:', error);
    process.exit(1);
  }
};

seedTeachers();