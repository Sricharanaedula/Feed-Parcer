import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="brand">
          <h1>FeedParser</h1>
          <p>Create an Account</p>
        </div>
        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
          <h2>Get Started</h2>
          <div class="form-group">
            <label for="name">Full Name</label>
            <input type="text" id="name" formControlName="name" placeholder="John Doe" />
          </div>
          <div class="form-group">
            <label for="email">Email Address</label>
            <input type="email" id="email" formControlName="email" placeholder="you@example.com" />
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" formControlName="password" placeholder="••••••••" />
          </div>
          <div *ngIf="errorMessage" class="error-msg">{{ errorMessage }}</div>
          <div *ngIf="successMessage" class="success-msg">{{ successMessage }}</div>
          <button type="submit" [disabled]="registerForm.invalid || isLoading" class="btn-primary">
            {{ isLoading ? 'Creating...' : 'Register' }}
          </button>
        </form>
        <p class="footer-text">
          Already have an account? <a routerLink="/login">Sign in</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #F8F5F5 0%, #EADDDE 100%);
      font-family: 'Poppins', sans-serif;
    }
    .auth-card {
      background: #FFFFFF;
      padding: 3rem;
      border-radius: 16px;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 10px 40px rgba(123, 30, 43, 0.15);
      color: #2D3748;
      border: 1px solid rgba(123, 30, 43, 0.05);
    }
    .brand { text-align: center; margin-bottom: 2.5rem; }
    .brand h1 { margin: 0; font-size: 2.2rem; color: #4A0F1A; font-weight: 700; letter-spacing: -0.5px;}
    .brand p { margin: 0.2rem 0 0; color: #718096; font-size: 0.9rem; }
    form h2 { margin-top: 0; margin-bottom: 1.5rem; font-size: 1.35rem; font-weight: 600; color: #7B1E2B;}
    .form-group { margin-bottom: 1.25rem; }
    label { display: block; margin-bottom: 0.5rem; color: #4A5568; font-size: 0.9rem; font-weight: 500;}
    input { width: 100%; padding: 0.85rem 1rem; border-radius: 8px; border: 1px solid #CBD5E0; background: #fff; color: #2D3748; outline: none; transition: all 0.3s; font-family: 'Poppins', sans-serif;}
    input:focus { border-color: #7B1E2B; box-shadow: 0 0 0 3px rgba(123, 30, 43, 0.1); }
    .btn-primary { width: 100%; padding: 0.9rem; background: #7B1E2B; border: none; border-radius: 8px; color: white; font-weight: 600; cursor: pointer; transition: all 0.3s; margin-top: 1rem; font-family: 'Poppins', sans-serif; font-size: 1rem;}
    .btn-primary:hover:not(:disabled) { background: #B23A48; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(178, 58, 72, 0.2);}
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .footer-text { text-align: center; margin-top: 1.8rem; font-size: 0.9rem; color: #718096; }
    a { color: #B23A48; text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; color: #7B1E2B;}
    .error-msg { color: #E53E3E; font-size: 0.875rem; margin-top: -0.5rem; margin-bottom: 1rem; }
    .success-msg { color: #38A169; font-size: 0.875rem; margin-top: -0.5rem; margin-bottom: 1rem; }
    * { box-sizing: border-box; }
  `]
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {
    this.registerForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit() {
    if (this.registerForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';
      this.authService.register(this.registerForm.value).subscribe({
        next: () => {
          this.successMessage = 'Registration successful! Redirecting to login...';
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 1500);
        },
        error: (err) => {
          this.errorMessage = err.error.message || 'Registration failed';
          this.isLoading = false;
        }
      });
    }
  }
}
