import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

interface LoginData {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface AdminData {
  email: string;
  password: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent implements OnInit {
  loginData: LoginData = {
    email: '',
    password: '',
    rememberMe: false
  };

  loginType: 'user' | 'admin' = 'user';
  showPassword = false;
  isLoading = false;
  currentTheme = 'light';

  constructor(
    private router: Router,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.loadTheme();
    if (isPlatformBrowser(this.platformId)) {
      this.addAnimationClasses();
      this.checkIfAlreadyLoggedIn();
    }
  }

  checkIfAlreadyLoggedIn(): void {
    const user = localStorage.getItem('user');
    const admin = localStorage.getItem('admin');
    
    if (admin) {
      const adminData = JSON.parse(admin);
      if (adminData.isLoggedIn && adminData.role === 'admin') {
        // Admin is already logged in, redirect to admin dashboard
        this.router.navigate(['/admin-dashboard']);
        return;
      }
    }
    
    if (user) {
      const userData = JSON.parse(user);
      if (userData.isLoggedIn) {
        // User is already logged in, redirect to dashboard
        this.router.navigate(['/dashboard']);
        return;
      }
    }
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.setAttribute('data-theme', this.currentTheme);
      localStorage.setItem('theme', this.currentTheme);
    }
  }

  loadTheme(): void {
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem('theme') || 'light';
      this.currentTheme = savedTheme;
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }

  addAnimationClasses(): void {
    // Add animation classes to elements after a short delay
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        const elements = document.querySelectorAll('.fade-in, .slide-up, .slide-down, .bounce-in');
        elements.forEach((element, index) => {
          setTimeout(() => {
            element.classList.add('animate');
          }, index * 100);
        });
      }, 100);
    }
  }

  onLogin(): void {
    if (this.validateForm()) {
      this.isLoading = true;
      
      if (this.loginType === 'admin') {
        this.handleAdminLogin();
      } else {
        this.handleUserLogin();
      }
    }
  }

  handleUserLogin(): void {
    this.authService.login({
      email: this.loginData.email,
      password: this.loginData.password
    }).subscribe({
      next: (response) => {
        // Store user data in localStorage
        localStorage.setItem('user', JSON.stringify({
          email: this.loginData.email,
          access_token: response.access_token,
          role: response.role,
          isLoggedIn: true
        }));
        
        this.showSuccessMessage('Login successful!');
        
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 1500);
        
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Login error:', error);
        this.showErrorMessage('Login failed. Please check your credentials.');
        this.isLoading = false;
      }
    });
  }

  handleAdminLogin(): void {
    this.authService.adminLogin({
      email: this.loginData.email,
      password: this.loginData.password
    }).subscribe({
      next: (response) => {
        // Store admin data in localStorage
        localStorage.setItem('admin', JSON.stringify({
          email: this.loginData.email,
          access_token: response.access_token,
          role: response.role,
          isLoggedIn: true
        }));
        
        this.showSuccessMessage('Admin login successful!');
        
        setTimeout(() => {
          this.router.navigate(['/admin-dashboard']);
        }, 1500);
        
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Admin login error:', error);
        this.showErrorMessage('Admin login failed. Please check your credentials.');
        this.isLoading = false;
      }
    });
  }

  validateForm(): boolean {
    if (!this.loginData.email || !this.loginData.password) {
      this.showErrorMessage('Please fill in all fields');
      return false;
    }
    
    if (!this.isValidEmail(this.loginData.email)) {
      this.showErrorMessage('Please enter a valid email address');
      return false;
    }
    
    if (this.loginData.password.length < 6) {
      this.showErrorMessage('Password must be at least 6 characters long');
      return false;
    }
    
    return true;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  showSuccessMessage(message: string = 'Login successful! Redirecting...'): void {
    if (isPlatformBrowser(this.platformId)) {
      // Create success notification
      const notification = document.createElement('div');
      notification.className = 'alert alert-success notification';
      notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
      `;
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideInRight 0.3s ease-out;
      `;
      
      document.body.appendChild(notification);
      
      // Remove notification after 3 seconds
      setTimeout(() => {
        notification.remove();
      }, 3000);
    }
  }

  showErrorMessage(message: string): void {
    if (isPlatformBrowser(this.platformId)) {
      // Create error notification
      const notification = document.createElement('div');
      notification.className = 'alert alert-danger notification';
      notification.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
      `;
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideInRight 0.3s ease-out;
      `;
      
      document.body.appendChild(notification);
      
      // Remove notification after 4 seconds
      setTimeout(() => {
        notification.remove();
      }, 4000);
    }
  }

  // Social login methods
  onGoogleLogin(): void {
    console.log('Google login clicked');
    // Implement Google OAuth here
  }

  onFacebookLogin(): void {
    console.log('Facebook login clicked');
    // Implement Facebook OAuth here
  }
}
