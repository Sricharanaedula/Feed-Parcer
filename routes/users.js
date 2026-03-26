const express = require('express');
const { body, param, validationResult, query } = require('express-validator');
const User = require('../models/User');
const Analysis = require('../models/Analysis');

const router = express.Router();

// Create new user
router.post('/', [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('displayName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Display name must be less than 50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { username, email, displayName, avatar } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }]
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: 'Username or email already in use'
      });
    }

    const user = new User({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      displayName: displayName || username,
      avatar,
      lastActive: new Date()
    });

    await user.save();

    res.status(201).json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      error: 'Failed to create user',
      message: error.message
    });
  }
});

// Get user by ID
router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid user ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to retrieve user',
      message: error.message
    });
  }
});

// Get user analytics
router.get('/:id/analytics', [
  param('id').isMongoId().withMessage('Invalid user ID'),
  query('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be between 1 and 365')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const userId = req.params.id;
    const days = parseInt(req.query.days) || 30;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get user's analyses in the specified period
    const analyses = await Analysis.find({
      userId,
      createdAt: { $gte: startDate }
    }).sort({ createdAt: -1 });

    // Get popular queries for this user
    const popularQueries = await Analysis.aggregate([
      { $match: { userId: mongoose.Types.ObjectId(userId) } },
      { $group: { _id: '$query', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Get daily analysis counts
    const dailyAnalyses = await Analysis.aggregate([
      {
        $match: {
          userId: mongoose.Types.ObjectId(userId),
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          displayName: user.displayName,
          totalAnalyses: user.analytics.totalAnalyses,
          accountAge: user.accountAge,
          subscriptionStatus: user.subscriptionStatus
        },
        analytics: {
          totalAnalyses: analyses.length,
          dailyAnalyses,
          popularQueries,
          period: `${days} days`,
          recentAnalyses: analyses.slice(0, 10)
        }
      }
    });

  } catch (error) {
    console.error('Get user analytics error:', error);
    res.status(500).json({
      error: 'Failed to retrieve user analytics',
      message: error.message
    });
  }
});

// Update user profile
router.put('/:id', [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('displayName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Display name must be less than 50 characters'),
  body('avatar')
    .optional()
    .trim()
    .isURL()
    .withMessage('Avatar must be a valid URL'),
  body('preferences.theme')
    .optional()
    .isIn(['light', 'dark', 'auto'])
    .withMessage('Theme must be light, dark, or auto'),
  body('preferences.language')
    .optional()
    .isLength({ min: 2, max: 5 })
    .withMessage('Language must be 2-5 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const userId = req.params.id;
    const updates = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      message: error.message
    });
  }
});

// Update user last active
router.post('/:id/activity', [
  param('id').isMongoId().withMessage('Invalid user ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    await user.updateLastActive();

    res.json({
      success: true,
      data: {
        lastActive: user.lastActive,
        loginCount: user.loginCount
      }
    });

  } catch (error) {
    console.error('Update user activity error:', error);
    res.status(500).json({
      error: 'Failed to update user activity',
      message: error.message
    });
  }
});

// Add favorite hashtag
router.post('/:id/favorites', [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('hashtag')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Hashtag must be between 1 and 50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { hashtag } = req.body;

    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    await user.addFavoriteHashtag(hashtag);

    res.json({
      success: true,
      data: {
        favoriteHashtags: user.analytics.favoriteHashtags
      }
    });

  } catch (error) {
    console.error('Add favorite hashtag error:', error);
    res.status(500).json({
      error: 'Failed to add favorite hashtag',
      message: error.message
    });
  }
});

// Get user's analyses
router.get('/:id/analyses', [
  param('id').isMongoId().withMessage('Invalid user ID'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sortBy').optional().isIn(['createdAt', 'viewCount', 'likeCount']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      id: userId,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.params;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const analyses = await Analysis.find({ userId })
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Analysis.countDocuments({ userId });

    res.json({
      success: true,
      data: analyses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get user analyses error:', error);
    res.status(500).json({
      error: 'Failed to retrieve user analyses',
      message: error.message
    });
  }
});

// Upgrade user subscription
router.post('/:id/upgrade', [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('plan')
    .isIn(['premium', 'enterprise'])
    .withMessage('Plan must be premium or enterprise'),
  body('durationMonths')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Duration must be between 1 and 12 months')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { plan, durationMonths = 1 } = req.body;

    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    await user.upgradeSubscription(plan, durationMonths);

    res.json({
      success: true,
      data: {
        subscription: user.subscription,
        subscriptionStatus: user.subscriptionStatus
      }
    });

  } catch (error) {
    console.error('Upgrade subscription error:', error);
    res.status(500).json({
      error: 'Failed to upgrade subscription',
      message: error.message
    });
  }
});

// Get user statistics (admin endpoint)
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await User.getUserStats();

    res.json({
      success: true,
      data: stats[0] || {
        totalUsers: 0,
        activeUsers: 0,
        premiumUsers: 0,
        totalAnalyses: 0
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: 'Failed to retrieve user statistics',
      message: error.message
    });
  }
});

module.exports = router;
