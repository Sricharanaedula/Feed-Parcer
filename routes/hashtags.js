const express = require('express');
const { query, param, validationResult } = require('express-validator');
const Hashtag = require('../models/Hashtag');
const Analysis = require('../models/Analysis');

const router = express.Router();

// Get all hashtags with pagination and filtering
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('category').optional().isIn([
    'technology', 'lifestyle', 'business', 'entertainment', 
    'sports', 'travel', 'food', 'fashion', 'health', 'education', 'other'
  ]),
  query('trending').optional().isBoolean(),
  query('search').optional().trim()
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
      page = 1,
      limit = 20,
      category,
      trending,
      search
    } = req.query;

    const skip = (page - 1) * limit;
    const filter = { isActive: true };

    if (category) {
      filter.category = category;
    }

    if (trending === 'true') {
      filter.isTrending = true;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { displayName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const hashtags = await Hashtag.find(filter)
      .sort({ trendScore: -1, popularity: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Hashtag.countDocuments(filter);

    res.json({
      success: true,
      data: hashtags,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get hashtags error:', error);
    res.status(500).json({
      error: 'Failed to retrieve hashtags',
      message: error.message
    });
  }
});

// Get trending hashtags
router.get('/trending', [
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const trendingHashtags = await Hashtag.findTrending(limit);

    res.json({
      success: true,
      data: trendingHashtags
    });

  } catch (error) {
    console.error('Get trending hashtags error:', error);
    res.status(500).json({
      error: 'Failed to retrieve trending hashtags',
      message: error.message
    });
  }
});

// Get hashtag by name
router.get('/:name', [
  param('name').trim().isLength({ min: 1 }).withMessage('Hashtag name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const name = req.params.name.toLowerCase().replace(/^#/, '');
    const hashtag = await Hashtag.findOne({ name, isActive: true });

    if (!hashtag) {
      return res.status(404).json({
        error: 'Hashtag not found'
      });
    }

    res.json({
      success: true,
      data: hashtag
    });

  } catch (error) {
    console.error('Get hashtag error:', error);
    res.status(500).json({
      error: 'Failed to retrieve hashtag',
      message: error.message
    });
  }
});

// Get hashtag analytics
router.get('/:name/analytics', [
  param('name').trim().isLength({ min: 1 }).withMessage('Hashtag name is required'),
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

    const name = req.params.name.toLowerCase().replace(/^#/, '');
    const days = parseInt(req.query.days) || 30;

    const hashtag = await Hashtag.findOne({ name, isActive: true });
    if (!hashtag) {
      return res.status(404).json({
        error: 'Hashtag not found'
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get analysis count for this hashtag in the specified period
    const analysisCount = await Analysis.countDocuments({
      query: { $regex: name, $options: 'i' },
      createdAt: { $gte: startDate }
    });

    // Get daily analysis counts
    const dailyAnalyses = await Analysis.aggregate([
      {
        $match: {
          query: { $regex: name, $options: 'i' },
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
        hashtag: {
          name: hashtag.name,
          displayName: hashtag.displayName,
          category: hashtag.category,
          popularity: hashtag.popularity,
          trendScore: hashtag.trendScore,
          isTrending: hashtag.isTrending
        },
        analytics: {
          totalAnalyses: analysisCount,
          dailyAnalyses,
          period: `${days} days`
        }
      }
    });

  } catch (error) {
    console.error('Get hashtag analytics error:', error);
    res.status(500).json({
      error: 'Failed to retrieve hashtag analytics',
      message: error.message
    });
  }
});

// Get hashtag categories
router.get('/categories/list', async (req, res) => {
  try {
    const categories = await Hashtag.distinct('category', { isActive: true });
    
    const categoryStats = await Hashtag.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        categories,
        stats: categoryStats
      }
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      error: 'Failed to retrieve categories',
      message: error.message
    });
  }
});

// Get hashtags by category
router.get('/category/:category', [
  param('category').isIn([
    'technology', 'lifestyle', 'business', 'entertainment', 
    'sports', 'travel', 'food', 'fashion', 'health', 'education', 'other'
  ]).withMessage('Invalid category'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { category } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const hashtags = await Hashtag.findByCategory(category, limit);

    res.json({
      success: true,
      data: hashtags
    });

  } catch (error) {
    console.error('Get hashtags by category error:', error);
    res.status(500).json({
      error: 'Failed to retrieve hashtags by category',
      message: error.message
    });
  }
});

// Search hashtags
router.get('/search/:query', [
  param('query').trim().isLength({ min: 1 }).withMessage('Search query is required'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { query: searchQuery } = req.params;
    const limit = parseInt(req.query.limit) || 20;

    const hashtags = await Hashtag.search(searchQuery, limit);

    res.json({
      success: true,
      data: hashtags
    });

  } catch (error) {
    console.error('Search hashtags error:', error);
    res.status(500).json({
      error: 'Failed to search hashtags',
      message: error.message
    });
  }
});

// Update hashtag popularity (internal endpoint)
router.post('/:name/usage', [
  param('name').trim().isLength({ min: 1 }).withMessage('Hashtag name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const name = req.params.name.toLowerCase().replace(/^#/, '');
    const hashtag = await Hashtag.updatePopularity(name);

    if (!hashtag) {
      return res.status(404).json({
        error: 'Hashtag not found'
      });
    }

    res.json({
      success: true,
      data: hashtag
    });

  } catch (error) {
    console.error('Update hashtag usage error:', error);
    res.status(500).json({
      error: 'Failed to update hashtag usage',
      message: error.message
    });
  }
});

// Calculate trend scores (admin endpoint)
router.post('/admin/calculate-trends', async (req, res) => {
  try {
    await Hashtag.calculateTrendScores();

    res.json({
      success: true,
      message: 'Trend scores calculated successfully'
    });

  } catch (error) {
    console.error('Calculate trend scores error:', error);
    res.status(500).json({
      error: 'Failed to calculate trend scores',
      message: error.message
    });
  }
});

module.exports = router;
