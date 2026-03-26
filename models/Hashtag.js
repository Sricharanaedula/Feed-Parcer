const mongoose = require('mongoose');

const HashtagSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    index: true
  },
  displayName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  category: {
    type: String,
    enum: [
      'technology',
      'lifestyle',
      'business',
      'entertainment',
      'sports',
      'travel',
      'food',
      'fashion',
      'health',
      'education',
      'other'
    ],
    default: 'other',
    index: true
  },
  popularity: {
    type: Number,
    default: 0,
    min: 0
  },
  trendScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  usageCount: {
    type: Number,
    default: 0,
    min: 0
  },
  lastUsed: {
    type: Date,
    default: Date.now
  },
  relatedHashtags: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hashtag'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isTrending: {
    type: Boolean,
    default: false
  },
  metadata: {
    source: {
      type: String,
      enum: ['user', 'system', 'imported'],
      default: 'user'
    },
    verified: {
      type: Boolean,
      default: false
    },
    language: {
      type: String,
      default: 'en'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
HashtagSchema.index({ name: 1 });
HashtagSchema.index({ category: 1, popularity: -1 });
HashtagSchema.index({ isTrending: 1, trendScore: -1 });
HashtagSchema.index({ lastUsed: -1 });

// Virtual for formatted name
HashtagSchema.virtual('formattedName').get(function() {
  return this.name.startsWith('#') ? this.name : `#${this.name}`;
});

// Virtual for trend status
HashtagSchema.virtual('trendStatus').get(function() {
  if (this.trendScore >= 80) return 'hot';
  if (this.trendScore >= 60) return 'trending';
  if (this.trendScore >= 40) return 'rising';
  return 'stable';
});

// Pre-save middleware to normalize name
HashtagSchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.name = this.name.toLowerCase().replace(/^#/, '');
    if (!this.displayName) {
      this.displayName = `#${this.name}`;
    }
  }
  next();
});

// Static method to find trending hashtags
HashtagSchema.statics.findTrending = function(limit = 20) {
  return this.find({ 
    isActive: true, 
    isTrending: true 
  })
  .sort({ trendScore: -1, lastUsed: -1 })
  .limit(limit);
};

// Static method to find by category
HashtagSchema.statics.findByCategory = function(category, limit = 50) {
  return this.find({ 
    category, 
    isActive: true 
  })
  .sort({ popularity: -1 })
  .limit(limit);
};

// Static method to search hashtags
HashtagSchema.statics.search = function(query, limit = 20) {
  return this.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { displayName: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } }
    ],
    isActive: true
  })
  .sort({ popularity: -1, trendScore: -1 })
  .limit(limit);
};

// Static method to update popularity
HashtagSchema.statics.updatePopularity = async function(hashtagName) {
  const hashtag = await this.findOne({ name: hashtagName.toLowerCase() });
  if (hashtag) {
    hashtag.usageCount += 1;
    hashtag.popularity += 1;
    hashtag.lastUsed = new Date();
    await hashtag.save();
  }
  return hashtag;
};

// Static method to calculate trend scores
HashtagSchema.statics.calculateTrendScores = async function() {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const hashtags = await this.find({ isActive: true });
  
  for (const hashtag of hashtags) {
    // Calculate trend score based on recent usage
    const recentUsage = hashtag.usageCount;
    const daysSinceLastUsed = (new Date() - hashtag.lastUsed) / (1000 * 60 * 60 * 24);
    
    let trendScore = 0;
    if (daysSinceLastUsed <= 1) trendScore = 90;
    else if (daysSinceLastUsed <= 3) trendScore = 70;
    else if (daysSinceLastUsed <= 7) trendScore = 50;
    else if (daysSinceLastUsed <= 14) trendScore = 30;
    else trendScore = 10;
    
    // Adjust based on usage count
    if (recentUsage > 100) trendScore += 10;
    else if (recentUsage > 50) trendScore += 5;
    
    hashtag.trendScore = Math.min(100, trendScore);
    hashtag.isTrending = trendScore >= 60;
    await hashtag.save();
  }
};

// Instance method to add related hashtag
HashtagSchema.methods.addRelatedHashtag = async function(relatedHashtagId) {
  if (!this.relatedHashtags.includes(relatedHashtagId)) {
    this.relatedHashtags.push(relatedHashtagId);
    await this.save();
  }
};

// Instance method to increment usage
HashtagSchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  this.popularity += 1;
  this.lastUsed = new Date();
  return this.save();
};

module.exports = mongoose.model('Hashtag', HashtagSchema);
