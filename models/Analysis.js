const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  timestamp: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  }
}, { _id: false });

const GroundingSourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  url: {
    type: String,
    required: true,
    trim: true
  }
}, { _id: false });

const AnalysisSchema = new mongoose.Schema({
  query: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  trendSummary: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  posts: {
    type: [PostSchema],
    required: true,
    validate: {
      validator: function(posts) {
        return posts && posts.length > 0;
      },
      message: 'At least one post is required'
    }
  },
  groundingSources: {
    type: [GroundingSourceSchema],
    default: []
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  sessionId: {
    type: String,
    index: true
  },
  metadata: {
    processingTime: {
      type: Number, // in milliseconds
      default: 0
    },
    retryCount: {
      type: Number,
      default: 0
    },
    source: {
      type: String,
      enum: ['api', 'mock', 'cached'],
      default: 'mock'
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  isPublic: {
    type: Boolean,
    default: true
  },
  viewCount: {
    type: Number,
    default: 0
  },
  likeCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
AnalysisSchema.index({ query: 'text', trendSummary: 'text' });
AnalysisSchema.index({ createdAt: -1 });
AnalysisSchema.index({ userId: 1, createdAt: -1 });
AnalysisSchema.index({ tags: 1 });

// Virtual for formatted creation date
AnalysisSchema.virtual('formattedDate').get(function() {
  return this.createdAt.toISOString();
});

// Virtual for post count
AnalysisSchema.virtual('postCount').get(function() {
  return this.posts ? this.posts.length : 0;
});

// Pre-save middleware to extract tags from query
AnalysisSchema.pre('save', function(next) {
  if (this.isModified('query')) {
    // Extract hashtags and keywords from query
    const hashtags = this.query.match(/#\w+/g) || [];
    const keywords = this.query.toLowerCase()
      .replace(/#/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2);
    
    this.tags = [...new Set([...hashtags, ...keywords])];
  }
  next();
});

// Static method to find popular queries
AnalysisSchema.statics.findPopularQueries = function(limit = 10) {
  return this.aggregate([
    { $group: { _id: '$query', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit }
  ]);
};

// Static method to find trending hashtags
AnalysisSchema.statics.findTrendingHashtags = function(days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return this.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 20 }
  ]);
};

// Instance method to increment view count
AnalysisSchema.methods.incrementViewCount = function() {
  this.viewCount += 1;
  return this.save();
};

// Instance method to like/unlike
AnalysisSchema.methods.toggleLike = function() {
  this.likeCount += 1;
  return this.save();
};

module.exports = mongoose.model('Analysis', AnalysisSchema);
