import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  role: string;
}

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = 'http://localhost:8000';

  constructor(private http: HttpClient) { }

  register(data: RegisterRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/register/`, data, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    });
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login/`, data, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    });
  }

  adminLogin(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/admin-login/`, data, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    });
  }

  getCurrentUser(token: string): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/me/`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('user') || !!localStorage.getItem('admin');
  }

  isAdmin(): boolean {
    const admin = localStorage.getItem('admin');
    if (admin) {
      const adminData = JSON.parse(admin);
      return adminData.role === 'admin' && adminData.isLoggedIn;
    }
    return false;
  }

  getToken(): string | null {
    const user = localStorage.getItem('user');
    const admin = localStorage.getItem('admin');
    
    if (user) {
      const userData = JSON.parse(user);
      return userData.access_token;
    }
    
    if (admin) {
      const adminData = JSON.parse(admin);
      return adminData.access_token;
    }
    
    return null;
  }

  logout(): Observable<any> {
    const token = this.getToken();
    if (token) {
      return this.http.post(`${this.baseUrl}/logout/`, {}, {
        headers: new HttpHeaders({
          'Authorization': `Bearer ${token}`
        })
      });
    }
    // If no token, just clear local storage
    localStorage.removeItem('user');
    localStorage.removeItem('admin');
    return new Observable(observer => {
      observer.next({ message: 'Logged out successfully' });
      observer.complete();
    });
  }

  adminLogout(): void {
    localStorage.removeItem('admin');
  }
}
