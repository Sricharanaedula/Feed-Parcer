import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FeedService } from '../../services/feed.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dashboard-container">
      
      <!-- Premium Hero Search Header -->
      <div class="search-hero">
        <div class="search-hero-content">
          <h1>Find what matters.</h1>
          <p>Scan real-time content across Reddit and Global NewsAPI instantly.</p>
          
          <div class="search-bar">
            <input type="text" [(ngModel)]="filters.keyword" placeholder="Search a topic, e.g., AI, Crypto..." (keyup.enter)="applyFilters()">
            <button class="btn-search" (click)="applyFilters()" [disabled]="isLoading">
              <span *ngIf="!isLoading">Search</span>
              <span *ngIf="isLoading" class="spinner"></span>
            </button>
          </div>
        </div>
      </div>

      <!-- Main Layout -->
      <div class="dashboard-layout">
        <aside class="sidebar">
          <div class="card-glass trending-card">
            <h3>Trending Now</h3>
            <p>Popular tracked keywords</p>
            <div class="tags">
              <span *ngFor="let keyword of trendingKeywords" class="tag" (click)="setKeywordFilter(keyword.keyword)">
                {{ keyword.keyword }}<span class="count">{{ keyword.count }}</span>
              </span>
            </div>
            <p *ngIf="trendingKeywords.length === 0" class="empty-text">No trends yet.</p>

            <button class="btn-outline-primary" (click)="syncFeeds()" [disabled]="isSyncing">
              {{ isSyncing ? 'Syncing...' : 'Sync Background Feeds' }}
            </button>
          </div>
        </aside>

        <!-- Dynamic Results -->
        <main class="feed-content">
          
          <div *ngIf="apiError" class="error-banner">
            <strong>Error:</strong> {{ apiError }}
          </div>

          <div *ngIf="!isLoading && redditPosts.length === 0 && newsArticles.length === 0" class="empty-state">
            <div class="empty-icon">📂</div>
            <h3>No results found</h3>
            <p>Try refining your search keyword above.</p>
          </div>

          <ng-container *ngIf="!isLoading">
            <div *ngIf="redditPosts.length > 0" class="results-section">
              <div class="section-title">
                <h2>Reddit Discussions</h2>
                <span class="pill-count">{{ redditPosts.length }} matches</span>
              </div>
              <div class="feeds-grid">
                <div class="feed-card" *ngFor="let feed of redditPosts">
                  <div class="feed-header">
                    <span class="badge badge-reddit">{{ feed.source }}</span>
                    <span class="date">{{ feed.timestamp | date:'mediumDate' }}</span>
                  </div>
                  <h4>{{ feed.title }}</h4>
                  <p>{{ feed.content | slice:0:150 }}{{ feed.content?.length > 150 ? '...' : '' }}</p>
                  <div class="feed-footer">
                    <a *ngIf="feed.url" [href]="feed.url" target="_blank" rel="noopener noreferrer">Read Full Post</a>
                  </div>
                </div>
              </div>
            </div>

            <div *ngIf="newsArticles.length > 0" class="results-section">
              <div class="section-title">
                <h2>News Articles</h2>
                <span class="pill-count">{{ newsArticles.length }} matches</span>
              </div>
              <div class="feeds-grid">
                <div class="feed-card" *ngFor="let feed of newsArticles">
                  <div class="feed-header">
                    <span class="badge badge-newsapi">{{ feed.source }}</span>
                    <span class="date">{{ feed.timestamp | date:'mediumDate' }}</span>
                  </div>
                  <h4>{{ feed.title }}</h4>
                  <p>{{ feed.content | slice:0:150 }}{{ feed.content?.length > 150 ? '...' : '' }}</p>
                  <div class="feed-footer">
                    <a *ngIf="feed.url" [href]="feed.url" target="_blank" rel="noopener noreferrer">Read Full Article</a>
                  </div>
                </div>
              </div>
            </div>
          </ng-container>

          <div *ngIf="isLoading" class="premium-loader-container">
            <div class="premium-loader"></div>
            <p>Scanning sources...</p>
          </div>

        </main>
      </div>
    </div>
  `,
  styles: [`
    :host {
      --primary: #7B1E2B;
      --dark: #4A0F1A;
      --accent: #B23A48;
      --bg: #F8F5F5;
      --white: #FFFFFF;
      --text-dark: #2D3748;
      --text-muted: #718096;
      --shadow-sm: 0 4px 6px rgba(123, 30, 43, 0.05);
      --shadow-md: 0 10px 25px rgba(123, 30, 43, 0.1);
      --shadow-lg: 0 20px 40px rgba(123, 30, 43, 0.15);
      --radius: 12px;
      --radius-pill: 50px;
    }

    .dashboard-container {
      background: var(--bg);
      min-height: calc(100vh - 72px);
      font-family: 'Poppins', sans-serif;
      padding-bottom: 4rem;
    }

    .search-hero {
      background: linear-gradient(135deg, var(--dark) 0%, var(--primary) 100%);
      padding: 5rem 2rem;
      text-align: center;
      color: var(--white);
      margin-bottom: -4rem; /* overlaps content nicely */
    }

    .search-hero-content {
      max-width: 800px;
      margin: 0 auto;
    }

    .search-hero h1 {
      font-size: 2.5rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
      letter-spacing: -0.5px;
    }

    .search-hero p {
      font-size: 1.1rem;
      opacity: 0.9;
      margin-bottom: 2.5rem;
      font-weight: 300;
    }

    .search-bar {
      display: flex;
      background: var(--white);
      padding: 0.5rem;
      border-radius: var(--radius-pill);
      box-shadow: var(--shadow-lg);
      max-width: 600px;
      margin: 0 auto;
      transition: transform 0.3s;
    }
    .search-bar:focus-within {
      transform: translateY(-2px);
    }

    .search-bar input {
      flex: 1;
      border: none;
      background: transparent;
      padding: 1rem 1.5rem;
      font-size: 1.1rem;
      color: var(--text-dark);
      outline: none;
      font-family: 'Poppins', sans-serif;
    }

    .btn-search {
      background: var(--primary);
      color: var(--white);
      border: none;
      padding: 0 2rem;
      border-radius: var(--radius-pill);
      font-weight: 600;
      font-size: 1.05rem;
      cursor: pointer;
      transition: all 0.3s;
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 120px;
    }
    .btn-search:hover:not(:disabled) {
      background: var(--accent);
    }

    .dashboard-layout {
      max-width: 1200px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 2.5rem;
      padding: 0 2rem;
      position: relative;
      z-index: 10;
    }

    .card-glass {
      background: var(--white);
      border-radius: var(--radius);
      padding: 2rem;
      box-shadow: var(--shadow-md);
      border: 1px solid rgba(123,30,43,0.05);
    }

    .trending-card h3 {
      font-size: 1.25rem;
      color: var(--dark);
      margin-top: 0;
      margin-bottom: 0.2rem;
    }
    .trending-card p {
      font-size: 0.85rem;
      color: var(--text-muted);
      margin-bottom: 1.5rem;
    }

    .tags { display: flex; flex-wrap: wrap; gap: 0.6rem; }
    .tag {
      background: rgba(178, 58, 72, 0.08); 
      color: var(--primary); 
      padding: 0.4rem 0.8rem;
      border-radius: 20px; 
      font-size: 0.8rem; 
      font-weight: 500;
      cursor: pointer; 
      transition: all 0.2s;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }
    .tag:hover { 
      background: var(--primary); 
      color: var(--white);
      transform: translateY(-2px); 
      box-shadow: 0 4px 10px rgba(123, 30, 43, 0.2);
    }
    .tag .count {
      background: rgba(0,0,0,0.1);
      border-radius: 50%;
      padding: 0.1rem 0.4rem;
      font-size: 0.7rem;
    }

    .btn-outline-primary {
      width: 100%;
      margin-top: 2rem;
      padding: 0.85rem;
      background: transparent;
      color: var(--primary);
      border: 2px solid rgba(123,30,43,0.2);
      border-radius: 8px;
      font-weight: 600;
      font-family: 'Poppins', sans-serif;
      cursor: pointer;
      transition: all 0.3s;
    }
    .btn-outline-primary:hover:not(:disabled) {
      border-color: var(--primary);
      background: rgba(123,30,43,0.05);
    }

    .feed-content {
      padding-top: 2rem;
    }

    .section-title {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .section-title h2 { margin: 0; color: var(--dark); font-weight: 700; font-size: 1.6rem; }
    .pill-count { background: rgba(178,30,43,0.1); color: var(--primary); padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600; }

    .results-section { margin-bottom: 4rem; }

    .feeds-grid {
      display: grid; 
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); 
      gap: 1.5rem; 
    }

    .feed-card {
      background: var(--white); 
      border: 1px solid rgba(0,0,0,0.04);
      border-radius: var(--radius); 
      padding: 1.8rem; 
      display: flex; 
      flex-direction: column;
      box-shadow: var(--shadow-sm);
      transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    }
    .feed-card:hover { 
      transform: translateY(-5px); 
      box-shadow: var(--shadow-md); 
      border-color: rgba(123,30,43,0.1);
    }

    .feed-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    
    .badge { padding: 0.3rem 0.8rem; border-radius: 6px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;}
    .badge-newsapi { background: rgba(178,58,72,0.1); color: var(--primary); }
    .badge-reddit { background: #FF450015; color: #FF4500; }
    
    .date { font-size: 0.8rem; color: var(--text-muted); font-weight: 500;}

    .feed-card h4 { margin: 0 0 0.8rem; font-size: 1.15rem; color: var(--text-dark); line-height: 1.4; font-weight: 600;}
    .feed-card p { font-size: 0.95rem; color: var(--text-muted); line-height: 1.6; flex: 1; margin: 0 0 1.5rem 0; font-weight: 300;}
    
    .feed-footer { border-top: 1px solid rgba(0,0,0,0.06); padding-top: 1.25rem;}
    .feed-footer a { 
      color: var(--primary); 
      font-size: 0.9rem; 
      font-weight: 600; 
      text-decoration: none; 
      display: inline-flex;
      align-items: center;
      transition: color 0.2s;
    }
    .feed-footer a:hover { color: var(--accent); }

    .empty-state { text-align: center; color: var(--text-muted); padding: 5rem 2rem; background: var(--white); border-radius: var(--radius); box-shadow: var(--shadow-sm); }
    .empty-state .empty-icon { font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;}
    .empty-state h3 { color: var(--dark); margin: 0 0 0.5rem; }

    .error-banner { padding: 1rem; border-radius: 8px; background: #FEF2F2; color: #991B1B; border: 1px solid #F87171; margin-bottom: 2rem;}

    .premium-loader-container { text-align: center; padding: 4rem 2rem; }
    .premium-loader {
      display: inline-block; width: 40px; height: 40px;
      border: 3px solid rgba(123, 30, 43, 0.2); 
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: spin 1s ease-in-out infinite;
      margin-bottom: 1rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* For smaller screens */
    @media (max-width: 900px) {
      .dashboard-layout { grid-template-columns: 1fr; }
      .search-hero { padding: 3rem 1.5rem; }
      .search-hero h1 { font-size: 2rem; }
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  redditPosts: any[] = [];
  newsArticles: any[] = [];
  trendingKeywords: any[] = [];
  isLoading = false;
  isSyncing = false;
  apiError = '';
  
  filters = {
    keyword: '',
    category: 'all',
    source: 'all'
  };

  private sub: Subscription = new Subscription();

  constructor(private feedService: FeedService) {}

  ngOnInit() {
    this.applyFilters();
    this.loadTrending();
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  applyFilters() {
    this.isLoading = true;
    this.apiError = '';
    this.sub.add(
      this.feedService.getFeeds(this.filters.keyword)
        .subscribe({
          next: (data) => {
            this.redditPosts = data.reddit || [];
            this.newsArticles = data.news || [];
            this.isLoading = false;
          },
          error: (err) => {
            console.error('Dashboard Live Search Error:', err);
            this.apiError = 'Failed to load live feeds. Ensure your correct NewsAPI key is embedded in .env and the backend is running.';
            this.redditPosts = [];
            this.newsArticles = [];
            this.isLoading = false;
          }
        })
    );
  }

  loadTrending() {
    this.sub.add(
      this.feedService.getTrendingKeywords().subscribe({
        next: (data) => this.trendingKeywords = data,
        error: (err) => console.error(err)
      })
    );
  }

  setKeywordFilter(keyword: string) {
    this.filters.keyword = keyword;
    this.applyFilters();
  }

  syncFeeds() {
    this.isSyncing = true;
    this.sub.add(
      this.feedService.syncFeeds().subscribe({
        next: () => {
          this.isSyncing = false;
          this.applyFilters(); // refresh feeds
          this.loadTrending(); // refresh trends
        },
        error: (err) => {
          console.error(err);
          this.isSyncing = false;
        }
      })
    );
  }
}
