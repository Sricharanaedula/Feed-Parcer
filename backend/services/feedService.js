const axios = require('axios');
const Feed = require('../models/Feed');

// Helper for extracting keywords
const excludedWords = new Set(['the', 'and', 'to', 'of', 'a', 'in', 'for', 'is', 'on', 'that', 'by', 'this', 'with', 'i', 'you', 'it', 'not', 'or', 'be', 'are', 'from', 'at', 'as', 'your', 'all', 'have', 'new', 'more', 'an', 'was', 'we', 'will', 'home', 'can', 'us', 'about', 'if', 'page', 'my', 'has', 'search']);

// Simple frequency map for keywords
exports.getTrendingKeywords = async () => {
  const feeds = await Feed.find({}).sort({ timestamp: -1 }).limit(100);
  const wordCounts = {};

  feeds.forEach(feed => {
    const text = (feed.title + ' ' + feed.content).toLowerCase();
    const words = text.replace(/[^\w\s]/g, '').split(/\s+/);

    words.forEach(word => {
      if (word.length > 3 && !excludedWords.has(word)) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    });
  });

  // Sort by frequency and take top 10
  const sortedKeywords = Object.entries(wordCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(entry => ({ keyword: entry[0], count: entry[1] }));

  return sortedKeywords;
};

exports.fetchNewsAPI = async () => {
  try {
    const apiKey = process.env.NEWS_API_KEY;
    if (!apiKey || apiKey === 'your_news_api_key_here') {
      console.warn("News API Key missing or invalid, skipping fetch.");
      return;
    }

    const response = await axios.get(`https://newsapi.org/v2/top-headlines?country=us&apiKey=${apiKey}`);
    const articles = response.data.articles || [];

    for (let article of articles) {
      if (!article.title || !article.description) continue;

      const existing = await Feed.findOne({ url: article.url });
      if (!existing) {
        await Feed.create({
          title: article.title,
          content: article.description,
          source: 'NewsAPI',
          category: 'general',
          url: article.url,
          timestamp: new Date(article.publishedAt || Date.now())
        });
      }
    }
  } catch (error) {
    console.error('Error fetching NewsAPI:', error.message);
  }
};

exports.fetchRedditAPI = async () => {
  try {
    // Fetching from a public json endpoint of a popular subreddit like r/technology
    const response = await axios.get('https://www.reddit.com/r/technology/top.json?limit=25');
    const posts = response.data.data.children || [];

    for (let post of posts) {
      const data = post.data;
      if (!data.title) continue;

      const existing = await Feed.findOne({ url: `https://reddit.com${data.permalink}` });
      if (!existing) {
        await Feed.create({
          title: data.title,
          content: data.selftext || data.title, // fallback to title if no body
          source: 'Reddit',
          category: 'technology',
          url: `https://reddit.com${data.permalink}`,
          timestamp: new Date(data.created_utc ? data.created_utc * 1000 : Date.now())
        });
      }
    }
  } catch (error) {
    console.error('Error fetching RedditAPI:', error.message);
  }
};

// Orchestrate initial sync
exports.syncFeeds = async () => {
  await this.fetchNewsAPI();
  await this.fetchRedditAPI();
};
