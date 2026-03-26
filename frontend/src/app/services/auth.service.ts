import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5000/api/auth';
  
  // Signal for reactive UI
  isAuthenticated = signal<boolean>(this.hasToken());
  userName = signal<string>(localStorage.getItem('userName') || '');

  constructor(private http: HttpClient, private router: Router) {}

  private hasToken() {
    return !!localStorage.getItem('token');
  }

  register(userData: any) {
    return this.http.post(`${this.apiUrl}/register`, userData);
  }

  login(credentials: any) {
    return this.http.post<any>(`${this.apiUrl}/login`, credentials).pipe(
      tap((res: any) => {
        if (res.token) {
          localStorage.setItem('token', res.token);
          localStorage.setItem('userName', res.name);
          this.isAuthenticated.set(true);
          this.userName.set(res.name);
          this.router.navigate(['/dashboard']);
        }
      })
    );
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    this.isAuthenticated.set(false);
    this.userName.set('');
    this.router.navigate(['/login']);
  }

  getToken() {
    return localStorage.getItem('token');
  }
}
