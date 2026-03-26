const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    index: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    index: true
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: 50
  },
  avatar: {
    type: String,
    trim: true
  },
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'dark'
    },
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    }
  },
  analytics: {
    totalAnalyses: {
      type: Number,
      default: 0
    },
    favoriteHashtags: [{
      type: String,
      trim: true
    }],
    lastActive: {
      type: Date,
      default: Date.now
    }
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'premium', 'enterprise'],
      default: 'free'
    },
    features: {
      maxAnalysesPerDay: {
        type: Number,
        default: 10
      },
      advancedAnalytics: {
        type: Boolean,
        default: false
      },
      apiAccess: {
        type: Boolean,
        default: false
      }
    },
    expiresAt: {
      type: Date
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  loginCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
UserSchema.index({ username: 1 });
UserSchema.index({ email: 1 });
UserSchema.index({ 'subscription.plan': 1 });
UserSchema.index({ lastActive: -1 });

// Virtual for full name
UserSchema.virtual('fullName').get(function() {
  return this.displayName || this.username;
});

// Virtual for account age
UserSchema.virtual('accountAge').get(function() {
  return Math.floor((new Date() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for subscription status
UserSchema.virtual('subscriptionStatus').get(function() {
  if (this.subscription.expiresAt && new Date() > this.subscription.expiresAt) {
    return 'expired';
  }
  return this.subscription.plan;
});

// Pre-save middleware
UserSchema.pre('save', function(next) {
  if (this.isModified('username')) {
    this.username = this.username.toLowerCase();
  }
  if (this.isModified('email')) {
    this.email = this.email.toLowerCase();
  }
  next();
});

// Static method to find active users
UserSchema.statics.findActiveUsers = function(days = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return this.find({
    isActive: true,
    lastActive: { $gte: cutoffDate }
  }).sort({ lastActive: -1 });
};

// Static method to find premium users
UserSchema.statics.findPremiumUsers = function() {
  return this.find({
    'subscription.plan': { $in: ['premium', 'enterprise'] },
    isActive: true
  });
};

// Static method to get user statistics
UserSchema.statics.getUserStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        activeUsers: {
          $sum: {
            $cond: [{ $eq: ['$isActive', true] }, 1, 0]
          }
        },
        premiumUsers: {
          $sum: {
            $cond: [
              { $in: ['$subscription.plan', ['premium', 'enterprise']] },
              1,
              0
            ]
          }
        },
        totalAnalyses: { $sum: '$analytics.totalAnalyses' }
      }
    }
  ]);
};

// Instance method to update last active
UserSchema.methods.updateLastActive = function() {
  this.lastActive = new Date();
  this.loginCount += 1;
  return this.save();
};

// Instance method to increment analysis count
UserSchema.methods.incrementAnalysisCount = function() {
  this.analytics.totalAnalyses += 1;
  return this.save();
};

// Instance method to add favorite hashtag
UserSchema.methods.addFavoriteHashtag = function(hashtag) {
  if (!this.analytics.favoriteHashtags.includes(hashtag)) {
    this.analytics.favoriteHashtags.push(hashtag);
    // Keep only last 20 favorites
    if (this.analytics.favoriteHashtags.length > 20) {
      this.analytics.favoriteHashtags = this.analytics.favoriteHashtags.slice(-20);
    }
    return this.save();
  }
};

// Instance method to check if user can perform analysis
UserSchema.methods.canPerformAnalysis = function() {
  if (this.subscription.plan === 'enterprise') return true;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // This would need to be implemented with daily analysis tracking
  // For now, just check the plan limits
  return this.subscription.features.maxAnalysesPerDay > 0;
};

// Instance method to upgrade subscription
UserSchema.methods.upgradeSubscription = function(plan, durationMonths = 1) {
  this.subscription.plan = plan;
  this.subscription.expiresAt = new Date();
  this.subscription.expiresAt.setMonth(this.subscription.expiresAt.getMonth() + durationMonths);
  
  // Update features based on plan
  switch (plan) {
    case 'premium':
      this.subscription.features.maxAnalysesPerDay = 100;
      this.subscription.features.advancedAnalytics = true;
      this.subscription.features.apiAccess = false;
      break;
    case 'enterprise':
      this.subscription.features.maxAnalysesPerDay = -1; // unlimited
      this.subscription.features.advancedAnalytics = true;
      this.subscription.features.apiAccess = true;
      break;
  }
  
  return this.save();
};

module.exports = mongoose.model('User', UserSchema);
