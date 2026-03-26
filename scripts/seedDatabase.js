const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Analysis = require('../models/Analysis');
const Hashtag = require('../models/Hashtag');
const User = require('../models/User');

// Sample data
const sampleUsers = [
  {
    username: 'demo_user',
    email: 'demo@example.com',
    displayName: 'Demo User',
    avatar: 'https://via.placeholder.com/150',
    preferences: {
      theme: 'dark',
      language: 'en',
      notifications: {
        email: true,
        push: true
      }
    },
    analytics: {
      totalAnalyses: 15,
      favoriteHashtags: ['#ai', '#tech', '#innovation'],
      lastActive: new Date()
    },
    subscription: {
      plan: 'premium',
      features: {
        maxAnalysesPerDay: 100,
        advancedAnalytics: true,
        apiAccess: false
      }
    }
  },
  {
    username: 'tech_enthusiast',
    email: 'tech@example.com',
    displayName: 'Tech Enthusiast',
    avatar: 'https://via.placeholder.com/150',
    preferences: {
      theme: 'dark',
      language: 'en',
      notifications: {
        email: true,
        push: false
      }
    },
    analytics: {
      totalAnalyses: 8,
      favoriteHashtags: ['#crypto', '#blockchain', '#defi'],
      lastActive: new Date()
    },
    subscription: {
      plan: 'free',
      features: {
        maxAnalysesPerDay: 10,
        advancedAnalytics: false,
        apiAccess: false
      }
    }
  }
];

const sampleHashtags = [
  {
    name: 'ai',
    displayName: '#AI',
    description: 'Artificial Intelligence and Machine Learning',
    category: 'technology',
    popularity: 95,
    trendScore: 88,
    usageCount: 150,
    isTrending: true,
    metadata: {
      source: 'system',
      verified: true,
      language: 'en'
    }
  },
  {
    name: 'crypto',
    displayName: '#Crypto',
    description: 'Cryptocurrency and Blockchain Technology',
    category: 'technology',
    popularity: 87,
    trendScore: 75,
    usageCount: 120,
    isTrending: true,
    metadata: {
      source: 'system',
      verified: true,
      language: 'en'
    }
  },
  {
    name: 'travel',
    displayName: '#Travel',
    description: 'Travel and Tourism',
    category: 'lifestyle',
    popularity: 78,
    trendScore: 65,
    usageCount: 95,
    isTrending: false,
    metadata: {
      source: 'system',
      verified: true,
      language: 'en'
    }
  },
  {
    name: 'fitness',
    displayName: '#Fitness',
    description: 'Health and Fitness',
    category: 'health',
    popularity: 82,
    trendScore: 70,
    usageCount: 110,
    isTrending: true,
    metadata: {
      source: 'system',
      verified: true,
      language: 'en'
    }
  },
  {
    name: 'sustainability',
    displayName: '#Sustainability',
    description: 'Environmental Sustainability',
    category: 'lifestyle',
    popularity: 73,
    trendScore: 60,
    usageCount: 85,
    isTrending: false,
    metadata: {
      source: 'system',
      verified: true,
      language: 'en'
    }
  }
];

const sampleAnalyses = [
  {
    query: 'ai',
    trendSummary: 'AI technology is revolutionizing industries worldwide, with breakthrough developments in machine learning and automation driving unprecedented innovation across sectors.',
    posts: [
      {
        username: 'TechInnovator2024',
        timestamp: '2 hours ago',
        content: 'Just witnessed the most incredible AI demo at the conference! The new language models are absolutely mind-blowing. The future is here! 🚀'
      },
      {
        username: 'DataScientist_Pro',
        timestamp: '4 hours ago',
        content: 'Spent the weekend building a custom AI model for my startup. The results are already exceeding expectations. AI is truly democratizing innovation.'
      },
      {
        username: 'FutureTech',
        timestamp: '6 hours ago',
        content: 'The latest AI developments are reshaping how we think about problem-solving. Every day brings new possibilities and opportunities.'
      },
      {
        username: 'AI_Enthusiast',
        timestamp: '8 hours ago',
        content: 'Attended an amazing AI workshop today. The practical applications are endless - from healthcare to finance. This technology is changing everything!'
      },
      {
        username: 'TechTrends',
        timestamp: '12 hours ago',
        content: 'Watching AI transform industries in real-time is incredible. The pace of innovation is accelerating, and we\'re just getting started.'
      }
    ],
    groundingSources: [
      {
        title: 'Latest AI Trends - Social Media Analytics',
        url: 'https://socialmediaanalytics.com/trends/ai'
      },
      {
        title: 'AI Market Research Report 2024',
        url: 'https://marketresearch.com/reports/ai-analysis'
      }
    ],
    metadata: {
      processingTime: 1500,
      retryCount: 0,
      source: 'mock'
    },
    tags: ['ai', 'artificial', 'intelligence', 'machine', 'learning'],
    viewCount: 25,
    likeCount: 8
  },
  {
    query: 'crypto',
    trendSummary: 'Cryptocurrency markets are showing renewed optimism as institutional adoption accelerates and regulatory clarity improves across major economies.',
    posts: [
      {
        username: 'CryptoTrader_Pro',
        timestamp: '1 hour ago',
        content: 'The market sentiment is really positive today! Seeing some great momentum in the altcoin space. Bullish on the long-term outlook! 📈'
      },
      {
        username: 'BlockchainDev',
        timestamp: '3 hours ago',
        content: 'Working on a new DeFi project and the innovation in this space is incredible. The technology is evolving so rapidly, it\'s exciting to be part of it.'
      },
      {
        username: 'CryptoNews',
        timestamp: '5 hours ago',
        content: 'Major institutional adoption news today! Big banks are finally embracing crypto. This is exactly what the space needed for mainstream acceptance.'
      },
      {
        username: 'DigitalAssets',
        timestamp: '7 hours ago',
        content: 'The regulatory clarity we\'ve been waiting for is finally here. This is a game-changer for the entire crypto ecosystem. Very bullish!'
      },
      {
        username: 'CryptoCommunity',
        timestamp: '9 hours ago',
        content: 'Love seeing the community grow stronger every day. The education and awareness around crypto is improving significantly. We\'re building the future!'
      }
    ],
    groundingSources: [
      {
        title: 'Latest Crypto Trends - Social Media Analytics',
        url: 'https://socialmediaanalytics.com/trends/crypto'
      },
      {
        title: 'Crypto Market Research Report 2024',
        url: 'https://marketresearch.com/reports/crypto-analysis'
      }
    ],
    metadata: {
      processingTime: 1200,
      retryCount: 0,
      source: 'mock'
    },
    tags: ['crypto', 'cryptocurrency', 'blockchain', 'bitcoin', 'defi'],
    viewCount: 18,
    likeCount: 5
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/social-media-analyzer', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await Analysis.deleteMany({});
    await Hashtag.deleteMany({});
    await User.deleteMany({});

    // Seed users
    console.log('👥 Seeding users...');
    const users = await User.insertMany(sampleUsers);
    console.log(`✅ Created ${users.length} users`);

    // Seed hashtags
    console.log('🏷️ Seeding hashtags...');
    const hashtags = await Hashtag.insertMany(sampleHashtags);
    console.log(`✅ Created ${hashtags.length} hashtags`);

    // Seed analyses with user references
    console.log('📊 Seeding analyses...');
    const analysesWithUsers = sampleAnalyses.map((analysis, index) => ({
      ...analysis,
      userId: users[index % users.length]._id,
      sessionId: require('uuid').v4()
    }));

    const analyses = await Analysis.insertMany(analysesWithUsers);
    console.log(`✅ Created ${analyses.length} analyses`);

    // Update user analytics
    console.log('📈 Updating user analytics...');
    for (const user of users) {
      const userAnalyses = await Analysis.countDocuments({ userId: user._id });
      await User.findByIdAndUpdate(user._id, {
        'analytics.totalAnalyses': userAnalyses
      });
    }

    // Calculate trend scores
    console.log('📊 Calculating trend scores...');
    await Hashtag.calculateTrendScores();

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Users: ${users.length}`);
    console.log(`- Hashtags: ${hashtags.length}`);
    console.log(`- Analyses: ${analyses.length}`);

  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
