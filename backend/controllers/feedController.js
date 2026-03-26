const Feed = require('../models/Feed');
const FeedService = require('../services/feedService');

// @route GET /api/feeds or POST /api/filter
const axios = require('axios');

exports.getFeeds = async (req, res) => {
  try {
    // 1. Check if query parameter (?q=keyword) is received correctly
    const keyword = req.query.q || req.body.keyword;
    
    if (!keyword) {
      return res.status(200).json({ reddit: [], news: [] });
    }

    let redditPosts = [];
    let newsArticles = [];

    // 2. Add error logging and handle API failures gracefully
    // Fetch Reddit Data
    try {
      const redditRes = await axios.get(`https://www.reddit.com/search.json?q=${encodeURIComponent(keyword)}`);
      if (redditRes.data && redditRes.data.data && redditRes.data.data.children) {
        redditPosts = redditRes.data.data.children.map(post => ({
          title: post.data.title,
          content: post.data.selftext,
          url: `https://reddit.com${post.data.permalink}`,
          source: 'Reddit',
          category: 'search',
          timestamp: post.data.created_utc * 1000
        }));
      }
    } catch (err) {
      console.error('Error fetching from Reddit API:', err.message);
    }

    // Fetch NewsAPI Data
    try {
      const apiKey = process.env.NEWS_API_KEY;
      if (apiKey && apiKey !== 'your_actual_news_api_key' && apiKey !== 'your_news_api_key_here') {
        const newsRes = await axios.get(`https://newsapi.org/v2/everything?q=${encodeURIComponent(keyword)}&apiKey=${apiKey}`);
        if (newsRes.data && newsRes.data.articles) {
          newsArticles = newsRes.data.articles.map(article => ({
            title: article.title,
            content: article.description,
            url: article.url,
            source: 'NewsAPI',
            category: 'search',
            timestamp: article.publishedAt
          }));
        }
      } else {
        console.log('Skipping NewsAPI: Invalid or missing API Key');
      }
    } catch (err) {
      console.error('Error fetching from News API:', err.message);
    }

    // 3. Return structured JSON
    res.status(200).json({
      reddit: redditPosts,
      news: newsArticles
    });
  } catch (error) {
    console.error('Live Search Controller Error:', error);
    res.status(500).json({ message: 'Error fetching live feeds', error: error.message });
  }
};

exports.getNews = async (req, res) => {
  try {
    const feeds = await Feed.find({ source: 'NewsAPI' }).sort({ timestamp: -1 });
    res.status(200).json(feeds);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching news feeds', error: error.message });
  }
};

exports.getReddit = async (req, res) => {
  try {
    const feeds = await Feed.find({ source: 'Reddit' }).sort({ timestamp: -1 });
    res.status(200).json(feeds);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reddit feeds', error: error.message });
  }
};

exports.syncFeeds = async (req, res) => {
  try {
    await FeedService.syncFeeds();
    res.status(200).json({ message: 'Feeds synchronized successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error syncing feeds', error: error.message });
  }
};

exports.getTrending = async (req, res) => {
  try {
    const trending = await FeedService.getTrendingKeywords();
    res.status(200).json(trending);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching trending keywords', error: error.message });
  }
};
