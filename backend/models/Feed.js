const mongoose = require('mongoose');

const feedSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  source: { type: String, required: true, enum: ['NewsAPI', 'Reddit'] },
  category: { type: String, required: true }, // e.g., 'technology', 'business', 'general'
  url: { type: String }, // link to the original post/article
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Feed', feedSchema);
