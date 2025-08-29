import { Injectable, inject, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard {
  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  canActivate(): boolean {
    if (isPlatformBrowser(this.platformId)) {
      const admin = localStorage.getItem('admin');
      if (admin) {
        const adminData = JSON.parse(admin);
        if (adminData.role === 'admin' && adminData.isLoggedIn) {
          return true;
        }
      }
      // If not admin, redirect to login
      const router = inject(Router);
      router.navigate(['/login']);
      return false;
    }
    // During server-side rendering, allow access
    return true;
  }
}

export const adminGuard: CanActivateFn = (route, state) => {
  return inject(AdminGuard).canActivate();
};
