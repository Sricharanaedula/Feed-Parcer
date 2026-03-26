import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FeedService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient) {}

  getFeeds(keyword: string): Observable<{reddit: any[], news: any[]}> {
    return this.http.get<{reddit: any[], news: any[]}>(`${this.apiUrl}/feeds?q=${encodeURIComponent(keyword)}`);
  }

  filterFeeds(payload: any): Observable<any[]> {
    return this.http.post<any[]>(`${this.apiUrl}/filter`, payload);
  }

  getNews(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/news`);
  }

  getReddit(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reddit`);
  }

  getTrendingKeywords(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/trending`);
  }

  syncFeeds(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/sync`);
  }
}
