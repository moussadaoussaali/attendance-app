const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    date: {
      type: Date,
      required: [true, 'La date de la séance est obligatoire'],
    },
    startTime: {
      type: String,
      required: [true, "L'heure de début est obligatoire"],
    },
    endTime: {
      type: String,
      required: [true, "L'heure de fin est obligatoire"],
    },
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed'], // Programmée, En cours, Terminée
      default: 'scheduled',
    },
    qrTokenHash: {
      type: String,
      default: null,
    },
    qrExpiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Session', sessionSchema);