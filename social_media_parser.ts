import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// TypeScript interfaces
interface Post {
  username: string;
  timestamp: string;
  content: string;
}

interface AnalysisResult {
  trendSummary: string;
  posts: Post[];
}

interface GroundingSource {
  title: string;
  url: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-gray-900 text-white">
      <!-- Header -->
      <div class="bg-gray-800 shadow-lg">
        <div class="max-w-4xl mx-auto px-4 py-6">
          <h1 class="text-3xl font-bold text-center text-blue-400 mb-2">
            📱 Social Media Hashtag Analyzer
          </h1>
          <p class="text-gray-300 text-center text-sm">
            Discover trending content and social media insights
          </p>
        </div>
      </div>

      <!-- Main Content -->
      <div class="max-w-4xl mx-auto px-4 py-8">
        <!-- Input Section -->
        <div class="bg-gray-800 rounded-xl p-6 mb-8 shadow-lg">
          <div class="space-y-4">
            <label for="hashtagInput" class="block text-lg font-semibold text-gray-200">
              Enter Hashtag or Keyword
            </label>
            <p class="text-sm text-gray-400 mb-4">
              (e.g., #AI, #travel, #crypto, #fitness)
            </p>
            
            <div class="flex flex-col sm:flex-row gap-3">
              <input
                id="hashtagInput"
                type="text"
                [(ngModel)]="query"
                placeholder="Enter hashtag or keyword..."
                class="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg 
                       text-white placeholder-gray-400 focus:outline-none focus:ring-2 
                       focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                [disabled]="loading()"
              />
              <button
                (click)="analyzeContent()"
                [disabled]="loading() || !query.trim()"
                class="px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 
                       disabled:cursor-not-allowed text-white font-semibold rounded-lg 
                       transition-all duration-200 transform hover:scale-105 
                       disabled:hover:scale-100 shadow-lg"
              >
                @if (loading()) {
                  <span class="flex items-center gap-2">
                    <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    Analyzing...
                  </span>
                } @else {
                  🔍 Analyze
                }
              </button>
            </div>
          </div>
        </div>

        <!-- Error Display -->
        @if (error()) {
          <div class="bg-red-900/20 border border-red-500/50 rounded-lg p-4 mb-6">
            <div class="flex items-center gap-3">
              <svg class="h-5 w-5 text-red-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
              </svg>
              <div>
                <h3 class="font-semibold text-red-400">Analysis Error</h3>
                <p class="text-red-300 text-sm mt-1">{{ error() }}</p>
              </div>
            </div>
          </div>
        }

        <!-- Results Section -->
        @if (results()) {
          <div class="space-y-6">
            <!-- Trend Summary -->
            <div class="bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-xl p-6 border border-blue-500/20">
              <h2 class="text-xl font-bold text-blue-300 mb-3 flex items-center gap-2">
                📈 Trend Summary
              </h2>
              <p class="text-gray-200 leading-relaxed">{{ results()?.trendSummary }}</p>
            </div>

            <!-- Social Media Posts -->
            <div class="bg-gray-800 rounded-xl p-6">
              <h2 class="text-xl font-bold text-green-300 mb-4 flex items-center gap-2">
                📱 Social Media Posts
              </h2>
              <div class="space-y-4 max-h-96 overflow-y-auto">
                @for (post of results()?.posts; track $index) {
                  <div class="bg-gray-700 rounded-lg p-4 border-l-4 border-green-500 hover:bg-gray-600 transition-colors duration-200">
                    <div class="flex items-center justify-between mb-2">
                      <span class="font-semibold text-green-400">@{{ post.username }}</span>
                      <span class="text-xs text-gray-400">{{ post.timestamp }}</span>
                    </div>
                    <p class="text-gray-200 text-sm leading-relaxed">{{ post.content }}</p>
                  </div>
                }
              </div>
            </div>

            <!-- Grounding Sources -->
            @if (groundingSources().length > 0) {
              <div class="bg-gray-800 rounded-xl p-6">
                <h2 class="text-xl font-bold text-yellow-300 mb-4 flex items-center gap-2">
                  🔗 Sources & Citations
                </h2>
                <div class="space-y-2">
                  @for (source of groundingSources(); track source.url) {
                    <a 
                      [href]="source.url" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      class="block p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors duration-200 
                             border border-gray-600 hover:border-yellow-500/50"
                    >
                      <div class="flex items-center gap-2">
                        <svg class="h-4 w-4 text-yellow-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fill-rule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clip-rule="evenodd"/>
                        </svg>
                        <span class="text-yellow-300 text-sm hover:text-yellow-200 transition-colors">
                          {{ source.title }}
                        </span>
                      </div>
                    </a>
                  }
                </div>
              </div>
            }
          </div>
        }

        <!-- Empty State -->
        @if (!results() && !loading() && !error()) {
          <div class="text-center py-12">
            <div class="text-6xl mb-4">🔍</div>
            <h3 class="text-xl font-semibold text-gray-300 mb-2">Ready to Analyze</h3>
            <p class="text-gray-400">Enter a hashtag or keyword above to discover trending content and social media insights.</p>
          </div>
        }
      </div>

      <!-- Footer -->
      <div class="bg-gray-800 mt-12">
        <div class="max-w-4xl mx-auto px-4 py-6 text-center">
          <p class="text-gray-400 text-sm">
            Social Media Hashtag Content Analyzer - Demo Version
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    
    /* Custom scrollbar for webkit browsers */
    .overflow-y-auto::-webkit-scrollbar {
      width: 6px;
    }
    
    .overflow-y-auto::-webkit-scrollbar-track {
      background: #374151;
      border-radius: 3px;
    }
    
    .overflow-y-auto::-webkit-scrollbar-thumb {
      background: #6b7280;
      border-radius: 3px;
    }
    
    .overflow-y-auto::-webkit-scrollbar-thumb:hover {
      background: #9ca3af;
    }
  `]
})
export class App {
  // Signals for state management
  query = signal('');
  loading = signal(false);
  results = signal<AnalysisResult | null>(null);
  error = signal<string | null>(null);
  groundingSources = signal<GroundingSource[]>([]);
  retryCount = signal(0);

  // Computed properties
  canAnalyze = computed(() => this.query().trim().length > 0 && !this.loading());

  // Mock configuration
  private readonly MOCK_DELAY = 2000; // 2 second delay to simulate API call
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY = 1000; // 1 second base delay

  constructor() {
    // No external dependencies needed
  }

  async analyzeContent(): Promise<void> {
    if (!this.query().trim() || this.loading()) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.results.set(null);
    this.groundingSources.set([]);

    try {
      const result = await this.callMockAPIWithRetry();
      this.results.set(result.analysis);
      this.groundingSources.set(result.sources);
      this.retryCount.set(0);
    } catch (err) {
      this.error.set(this.getErrorMessage(err));
      this.results.set(null);
      this.groundingSources.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private async callMockAPIWithRetry(): Promise<{ analysis: AnalysisResult; sources: GroundingSource[] }> {
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        return await this.callMockAPI();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < this.MAX_RETRIES) {
          const delay = this.RETRY_DELAY * Math.pow(2, attempt); // Exponential backoff
          console.log(`Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
          await this.delay(delay);
        }
      }
    }
    
    throw lastError || new Error('Maximum retry attempts exceeded');
  }

  private async callMockAPI(): Promise<{ analysis: AnalysisResult; sources: GroundingSource[] }> {
    // Simulate API delay
    await this.delay(this.MOCK_DELAY);
    
    // Simulate occasional failures for retry testing (10% chance)
    if (Math.random() < 0.1) {
      throw new Error('Simulated network error');
    }

    const query = this.query().toLowerCase();
    const analysis = this.generateMockAnalysis(query);
    const sources = this.generateMockSources(query);

    return { analysis, sources };
  }

  private generateMockAnalysis(query: string): AnalysisResult {
    const trendData = this.getTrendData(query);
    
    return {
      trendSummary: trendData.summary,
      posts: trendData.posts
    };
  }

  private getTrendData(query: string) {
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

  private generateMockSources(query: string): GroundingSource[] {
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

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      if (error.message.includes('Simulated network error')) {
        return 'Network error occurred. Please try again.';
      }
      if (error.message.includes('network') || error.message.includes('fetch')) {
        return 'Network error. Please check your internet connection and try again.';
      }
      if (error.message.includes('quota') || error.message.includes('limit')) {
        return 'Service temporarily unavailable. Please try again later.';
      }
      return error.message;
    }
    return 'An unexpected error occurred. Please try again.';
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
