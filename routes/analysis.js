const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Analysis = require('../models/Analysis');
const Hashtag = require('../models/Hashtag');
const User = require('../models/User');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Validation middleware
const validateAnalysisRequest = [
  body('query')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Query must be between 1 and 100 characters'),
  body('userId').optional().isMongoId().withMessage('Invalid user ID'),
  body('sessionId').optional().isUUID().withMessage('Invalid session ID')
];

// Create new analysis
router.post('/', validateAnalysisRequest, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { query, userId, sessionId } = req.body;
    const startTime = Date.now();

    // Check if analysis already exists for this query (caching)
    const existingAnalysis = await Analysis.findOne({
      query: query.toLowerCase(),
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
    }).sort({ createdAt: -1 });

    if (existingAnalysis) {
      // Update metadata to indicate cached result
      existingAnalysis.metadata.source = 'cached';
      await existingAnalysis.save();
      
      return res.status(200).json({
        success: true,
        data: existingAnalysis,
        cached: true,
        processingTime: Date.now() - startTime
      });
    }

    // Generate mock analysis data
    const analysisData = await generateMockAnalysis(query);
    const processingTime = Date.now() - startTime;

    // Create new analysis
    const analysis = new Analysis({
      query: query.toLowerCase(),
      trendSummary: analysisData.trendSummary,
      posts: analysisData.posts,
      groundingSources: analysisData.sources,
      userId: userId || null,
      sessionId: sessionId || uuidv4(),
      metadata: {
        processingTime,
        retryCount: 0,
        source: 'mock'
      }
    });

    await analysis.save();

    // Update hashtag popularity
    await Hashtag.updatePopularity(query);

    // Update user analytics if userId provided
    if (userId) {
      await User.findByIdAndUpdate(userId, {
        $inc: { 'analytics.totalAnalyses': 1 },
        $set: { lastActive: new Date() }
      });
    }

    res.status(201).json({
      success: true,
      data: analysis,
      cached: false,
      processingTime
    });

  } catch (error) {
    console.error('Analysis creation error:', error);
    res.status(500).json({
      error: 'Failed to create analysis',
      message: error.message
    });
  }
});

// Get analysis by ID
router.get('/:id', async (req, res) => {
  try {
    const analysis = await Analysis.findById(req.params.id);
    
    if (!analysis) {
      return res.status(404).json({
        error: 'Analysis not found'
      });
    }

    // Increment view count
    await analysis.incrementViewCount();

    res.json({
      success: true,
      data: analysis
    });

  } catch (error) {
    console.error('Get analysis error:', error);
    res.status(500).json({
      error: 'Failed to retrieve analysis',
      message: error.message
    });
  }
});

// Get analyses with pagination and filtering
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('query').optional().trim(),
  query('userId').optional().isMongoId(),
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
      page = 1,
      limit = 20,
      query: searchQuery,
      userId,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    // Build filter
    const filter = { isPublic: true };
    if (searchQuery) {
      filter.$or = [
        { query: { $regex: searchQuery, $options: 'i' } },
        { trendSummary: { $regex: searchQuery, $options: 'i' } }
      ];
    }
    if (userId) {
      filter.userId = userId;
    }

    const analyses = await Analysis.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('userId', 'username displayName avatar');

    const total = await Analysis.countDocuments(filter);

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
    console.error('Get analyses error:', error);
    res.status(500).json({
      error: 'Failed to retrieve analyses',
      message: error.message
    });
  }
});

// Like/unlike analysis
router.post('/:id/like', async (req, res) => {
  try {
    const analysis = await Analysis.findById(req.params.id);
    
    if (!analysis) {
      return res.status(404).json({
        error: 'Analysis not found'
      });
    }

    await analysis.toggleLike();

    res.json({
      success: true,
      data: {
        likeCount: analysis.likeCount
      }
    });

  } catch (error) {
    console.error('Like analysis error:', error);
    res.status(500).json({
      error: 'Failed to like analysis',
      message: error.message
    });
  }
});

// Get popular queries
router.get('/stats/popular-queries', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const popularQueries = await Analysis.findPopularQueries(limit);

    res.json({
      success: true,
      data: popularQueries
    });

  } catch (error) {
    console.error('Get popular queries error:', error);
    res.status(500).json({
      error: 'Failed to retrieve popular queries',
      message: error.message
    });
  }
});

// Get trending hashtags
router.get('/stats/trending-hashtags', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const trendingHashtags = await Analysis.findTrendingHashtags(days);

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

// Mock analysis generator
async function generateMockAnalysis(query) {
  const trendData = getTrendData(query.toLowerCase());
  
  return {
    trendSummary: trendData.summary,
    posts: trendData.posts,
    sources: generateMockSources(query)
  };
}

function getTrendData(query) {
  const trendTemplates = {
    'ai': {
      summary: "AI technology is revolutionizing industries worldwide, with breakthrough developments in machine learning and automation driving unprecedented innovation across sectors.",
      posts: [
        {
          username: "TechInnovator2024",
          timestamp: "2 hours ago",
          content: "Just witnessed the most incredible AI demo at the conference! The new language models are absolutely mind-blowing. The future is here! 🚀"
        },
        {
          username: "DataScientist_Pro",
          timestamp: "4 hours ago", 
          content: "Spent the weekend building a custom AI model for my startup. The results are already exceeding expectations. AI is truly democratizing innovation."
        },
        {
          username: "FutureTech",
          timestamp: "6 hours ago",
          content: "The latest AI developments are reshaping how we think about problem-solving. Every day brings new possibilities and opportunities."
        },
        {
          username: "AI_Enthusiast",
          timestamp: "8 hours ago",
          content: "Attended an amazing AI workshop today. The practical applications are endless - from healthcare to finance. This technology is changing everything!"
        },
        {
          username: "TechTrends",
          timestamp: "12 hours ago",
          content: "Watching AI transform industries in real-time is incredible. The pace of innovation is accelerating, and we're just getting started."
        }
      ]
    },
    'travel': {
      summary: "Travel is experiencing a major resurgence as people embrace new destinations and sustainable tourism practices, creating unforgettable experiences worldwide.",
      posts: [
        {
          username: "WanderlustAdventures",
          timestamp: "1 hour ago",
          content: "Just landed in Bali and I'm already in love with this place! The culture, the food, the people - everything is absolutely magical. 🌴"
        },
        {
          username: "TravelBug_2024",
          timestamp: "3 hours ago",
          content: "Exploring the hidden gems of Portugal today. The architecture here is stunning, and the local cuisine is beyond amazing. Travel never disappoints!"
        },
        {
          username: "GlobeTrotter",
          timestamp: "5 hours ago",
          content: "Sustainable travel is the way forward! Just discovered this eco-friendly resort in Costa Rica. Traveling responsibly feels so much better."
        },
        {
          username: "AdventureSeeker",
          timestamp: "7 hours ago",
          content: "Hiking through the Swiss Alps today. The views are absolutely breathtaking! Every step reminds me why I love exploring new places."
        },
        {
          username: "TravelDiaries",
          timestamp: "10 hours ago",
          content: "Met the most amazing people during my solo trip to Japan. Travel opens your mind and heart in ways you never expect. Life-changing experience!"
        }
      ]
    },
    'crypto': {
      summary: "Cryptocurrency markets are showing renewed optimism as institutional adoption accelerates and regulatory clarity improves across major economies.",
      posts: [
        {
          username: "CryptoTrader_Pro",
          timestamp: "1 hour ago",
          content: "The market sentiment is really positive today! Seeing some great momentum in the altcoin space. Bullish on the long-term outlook! 📈"
        },
        {
          username: "BlockchainDev",
          timestamp: "3 hours ago",
          content: "Working on a new DeFi project and the innovation in this space is incredible. The technology is evolving so rapidly, it's exciting to be part of it."
        },
        {
          username: "CryptoNews",
          timestamp: "5 hours ago",
          content: "Major institutional adoption news today! Big banks are finally embracing crypto. This is exactly what the space needed for mainstream acceptance."
        },
        {
          username: "DigitalAssets",
          timestamp: "7 hours ago",
          content: "The regulatory clarity we've been waiting for is finally here. This is a game-changer for the entire crypto ecosystem. Very bullish!"
        },
        {
          username: "CryptoCommunity",
          timestamp: "9 hours ago",
          content: "Love seeing the community grow stronger every day. The education and awareness around crypto is improving significantly. We're building the future!"
        }
      ]
    },
    'fitness': {
      summary: "Fitness trends are evolving with a focus on holistic wellness, combining traditional workouts with mental health and sustainable lifestyle practices.",
      posts: [
        {
          username: "FitnessMotivation",
          timestamp: "2 hours ago",
          content: "Just completed an amazing HIIT session! The energy and endorphins are incredible. Consistency is key, and I'm feeling stronger every day! 💪"
        },
        {
          username: "WellnessJourney",
          timestamp: "4 hours ago",
          content: "Started incorporating yoga into my routine and it's been life-changing. The mind-body connection is so powerful. Fitness is about more than just physical strength."
        },
        {
          username: "HealthyLifestyle",
          timestamp: "6 hours ago",
          content: "Meal prep Sunday is complete! Nutrition is 70% of the fitness equation. Fueling your body right makes all the difference in your workouts."
        },
        {
          username: "FitLife_2024",
          timestamp: "8 hours ago",
          content: "Outdoor workout in the park today - nothing beats fresh air and natural light! Nature workouts are my new favorite way to stay active."
        },
        {
          username: "StrengthTraining",
          timestamp: "10 hours ago",
          content: "Hit a new personal record in the gym today! The progress might be slow, but every small victory counts. Celebrating the journey, not just the destination."
        }
      ]
    }
  };

  // Default fallback for any other queries
  const defaultTrend = {
    summary: `The ${query} trend is gaining significant momentum across social media platforms, with users sharing their experiences and insights about this exciting topic.`,
    posts: [
      {
        username: "TrendWatcher",
        timestamp: "1 hour ago",
        content: `Just discovered this amazing ${query} content! The community around this topic is so engaging and supportive. Love being part of this trend!`
      },
      {
        username: "SocialMedia_Pro",
        timestamp: "3 hours ago",
        content: `The ${query} discussions are getting really interesting. People are sharing such valuable insights and experiences. This is why I love social media!`
      },
      {
        username: "ContentCreator",
        timestamp: "5 hours ago",
        content: `Creating content around ${query} has been so rewarding. The engagement and feedback from the community has been incredible. This trend is here to stay!`
      },
      {
        username: "CommunityBuilder",
        timestamp: "7 hours ago",
        content: `The ${query} community is growing stronger every day. People are connecting, sharing knowledge, and building something amazing together.`
      },
      {
        username: "TrendAnalyst",
        timestamp: "9 hours ago",
        content: `Analyzing the ${query} trend and the data is fascinating. The growth and engagement metrics are impressive. This is definitely one to watch!`
      }
    ]
  };

  // Find matching trend or use default
  for (const [key, trend] of Object.entries(trendTemplates)) {
    if (query.includes(key)) {
      return trend;
    }
  }

  return defaultTrend;
}

function generateMockSources(query) {
  const sourceTemplates = [
    {
      title: `Latest ${query} Trends - Social Media Analytics`,
      url: `https://socialmediaanalytics.com/trends/${query.replace('#', '')}`
    },
    {
      title: `${query} Market Research Report 2024`,
      url: `https://marketresearch.com/reports/${query.replace('#', '')}-analysis`
    },
    {
      title: `Industry Insights: ${query} Growth Patterns`,
      url: `https://industryinsights.com/${query.replace('#', '')}-growth`
    }
  ];

  // Return 1-3 random sources
  const numSources = Math.floor(Math.random() * 3) + 1;
  return sourceTemplates.slice(0, numSources);
}

module.exports = router;
