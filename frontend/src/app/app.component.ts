import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <nav *ngIf="authService.isAuthenticated()" class="navbar">
      <div class="nav-brand">FeedParser</div>
      <div class="nav-user">
        <span>Hi, {{ authService.userName() }}</span>
        <button (click)="authService.logout()" class="btn-logout">Logout</button>
      </div>
    </nav>
    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');

    :host {
      --primary: #7B1E2B;
      --dark: #4A0F1A;
      --accent: #B23A48;
      --bg: #F8F5F5;
      --text-main: #2D3748;
      --text-muted: #718096;
    }

    .navbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 3rem;
      background: var(--dark);
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .nav-brand {
      font-size: 1.5rem;
      font-weight: 700;
      color: #fff;
      font-family: 'Poppins', sans-serif;
      letter-spacing: 0.5px;
    }
    .nav-brand span {
      color: var(--accent);
    }
    .nav-user {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      color: #F8F5F5;
      font-weight: 500;
      font-family: 'Poppins', sans-serif;
    }
    .btn-logout {
      background: transparent;
      border: 1px solid rgba(255,255,255,0.4);
      color: #fff;
      padding: 0.5rem 1.25rem;
      border-radius: 50px;
      cursor: pointer;
      font-weight: 500;
      font-family: 'Poppins', sans-serif;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .btn-logout:hover {
      background: rgba(255,255,255,0.1);
      border-color: #fff;
      transform: translateY(-1px);
    }
    main {
      min-height: calc(100vh - 72px);
      background: var(--bg);
      font-family: 'Poppins', sans-serif;
      color: var(--text-main);
    }
    
    /* Global Resets */
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); font-family: 'Poppins', sans-serif; }
  `]
})
export class AppComponent {
  constructor(public authService: AuthService) {}
}
