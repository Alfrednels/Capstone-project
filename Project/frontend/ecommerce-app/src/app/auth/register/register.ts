import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CustomerService } from '../../services/customer.service';

interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  agreeToTerms: boolean;
  newsletter: boolean;
  isAdmin: boolean;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrls: ['./register.css']
})
export class RegisterComponent implements OnInit {
  registerData: RegisterData = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
    newsletter: false,
    isAdmin: false
  };

  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  currentTheme = 'light';
  passwordStrength = 0;
  passwordStrengthText = '';

  constructor(
    private router: Router,
    private authService: AuthService,
    private customerService: CustomerService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.loadTheme();
    this.addAnimationClasses();
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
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

  onPasswordChange(): void {
    this.calculatePasswordStrength();
  }

  calculatePasswordStrength(): void {
    const password = this.registerData.password;
    let strength = 0;
    let text = '';

    if (password.length === 0) {
      this.passwordStrength = 0;
      this.passwordStrengthText = '';
      return;
    }

    // Length check
    if (password.length >= 8) strength += 25;
    if (password.length >= 12) strength += 10;

    // Character variety checks
    if (/[a-z]/.test(password)) strength += 15;
    if (/[A-Z]/.test(password)) strength += 15;
    if (/[0-9]/.test(password)) strength += 15;
    if (/[^A-Za-z0-9]/.test(password)) strength += 20;

    // Ensure strength doesn't exceed 100
    strength = Math.min(strength, 100);
    this.passwordStrength = strength;

    // Set strength text
    if (strength < 25) {
      text = 'Very Weak';
    } else if (strength < 50) {
      text = 'Weak';
    } else if (strength < 75) {
      text = 'Fair';
    } else if (strength < 90) {
      text = 'Good';
    } else {
      text = 'Strong';
    }

    this.passwordStrengthText = text;
  }

  onRegister(): void {
    if (this.validateForm()) {
      this.isLoading = true;
      
      // Prepare registration data for backend
      const registrationData = {
        name: `${this.registerData.firstName} ${this.registerData.lastName}`,
        email: this.registerData.email,
        password: this.registerData.password
      };

      // Make API call to backend
      this.authService.register(registrationData).subscribe({
        next: (response: any) => {
          console.log('Registration successful:', response);
          
          // Store user data locally for frontend use
          if (isPlatformBrowser(this.platformId)) {
            const userData = {
              id: response.id,
              firstName: this.registerData.firstName,
              lastName: this.registerData.lastName,
              email: this.registerData.email,
              phone: this.registerData.phone,
              isLoggedIn: true,
              isNewUser: true
            };
            
            localStorage.setItem('user', JSON.stringify(userData));
            
            // Also store in registeredUsers for login functionality
            const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
            const newUser = {
              firstName: this.registerData.firstName,
              lastName: this.registerData.lastName,
              email: this.registerData.email,
              phone: this.registerData.phone,
              password: this.registerData.password
            };
            registeredUsers.push(newUser);
            localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
            
            // Add new customer to admin dashboard
            this.customerService.addNewCustomer({
              id: response.user_id || response.id,
              firstName: this.registerData.firstName,
              lastName: this.registerData.lastName,
              email: this.registerData.email,
              phone: this.registerData.phone
            });
            
            // Show success message
            this.showSuccessMessage('Account created successfully! Welcome to ShopHub!');
            
            // Redirect to dashboard after a short delay
            setTimeout(() => {
              this.router.navigate(['/dashboard']);
            }, 2000);
          }
          
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Registration failed:', error);
          
          let errorMessage = 'Registration failed. Please try again.';
          
          if (error.status === 409) {
            errorMessage = 'Email already exists. Please use a different email.';
          } else if (error.status === 400) {
            errorMessage = 'Invalid registration data. Please check your information.';
          }
          
          this.showErrorMessage(errorMessage);
          this.isLoading = false;
        }
      });
    }
  }

  validateForm(): boolean {
    // Check required fields
    if (!this.registerData.firstName || !this.registerData.lastName || 
        !this.registerData.email || !this.registerData.phone || 
        !this.registerData.password || !this.registerData.confirmPassword) {
      this.showErrorMessage('Please fill in all required fields');
      return false;
    }
    
    // Email validation
    if (!this.isValidEmail(this.registerData.email)) {
      this.showErrorMessage('Please enter a valid email address');
      return false;
    }
    
    // Phone validation
    if (!this.isValidPhone(this.registerData.phone)) {
      this.showErrorMessage('Please enter a valid phone number');
      return false;
    }
    
    // Password validation
    if (this.registerData.password.length < 8) {
      this.showErrorMessage('Password must be at least 8 characters long');
      return false;
    }
    
    if (this.passwordStrength < 50) {
      this.showErrorMessage('Please choose a stronger password');
      return false;
    }
    
    // Password confirmation
    if (this.registerData.password !== this.registerData.confirmPassword) {
      this.showErrorMessage('Passwords do not match');
      return false;
    }
    
    // Terms agreement
    if (!this.registerData.agreeToTerms) {
      this.showErrorMessage('Please agree to the Terms & Conditions');
      return false;
    }
    
    return true;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isValidPhone(phone: string): boolean {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  showSuccessMessage(message: string = 'Account created successfully! Welcome to ShopHub!'): void {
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
      
      // Remove notification after 4 seconds
      setTimeout(() => {
        notification.remove();
      }, 4000);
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

  // Social register methods
  onGoogleRegister(): void {
    console.log('Google register clicked');
    // Implement Google OAuth here
  }

  onFacebookRegister(): void {
    console.log('Facebook register clicked');
    // Implement Facebook OAuth here
  }

  // Password strength getter for template
  getPasswordStrengthClass(): string {
    if (this.passwordStrength < 25) return 'weak';
    if (this.passwordStrength < 50) return 'fair';
    if (this.passwordStrength < 75) return 'good';
    return 'strong';
  }
}
