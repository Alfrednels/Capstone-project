import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService, Product } from '../services/product.service';
import { OrderService } from '../services/order.service';

interface ProductWithImage extends Product {
  image: string;
  sku?: string;
  brand?: string;
}

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './product.html',
  styleUrls: ['./product.css']
})
export class ProductComponent implements OnInit {
  product: ProductWithImage | null = null;
  loading = true;
  productId: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productService: ProductService,
    private orderService: OrderService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.productId = +params['id'];
      this.loadProduct();
    });
  }

  loadProduct(): void {
    if (!this.productId) {
      this.loading = false;
      return;
    }

    // First try to load from localStorage
    if (isPlatformBrowser(this.platformId)) {
      const adminProductsData = localStorage.getItem('adminProducts');
      const productsData = localStorage.getItem('products');
      
      let localStorageProducts: any[] = [];
      
      if (adminProductsData) {
        localStorageProducts = JSON.parse(adminProductsData);
      } else if (productsData) {
        localStorageProducts = JSON.parse(productsData);
      }
      
      const foundProduct = localStorageProducts.find(p => p.id === this.productId);
      if (foundProduct) {
        this.product = foundProduct;
        this.loading = false;
        return;
      }
    }

    // If not found in localStorage, try API
    this.productService.getProduct(this.productId).subscribe({
      next: (response: any) => {
        this.product = {
          ...response,
          image: response.image || this.getProductImage(response.category),
          sku: response.sku || this.generateSKU(response.name),
          brand: response.brand || 'Unknown'
        };
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error loading product:', error);
        this.loading = false;
      }
    });
  }

  addToCart(): void {
    if (!this.product) return;

    if (isPlatformBrowser(this.platformId)) {
      // Get current cart from localStorage
      let cart = JSON.parse(localStorage.getItem('cart') || '[]');
      
      // Check if product already exists in cart
      const existingItem = cart.find((item: any) => item.id === this.product!.id);
      
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          id: this.product.id,
          productId: this.product.id,
          name: this.product.name,
          price: this.product.price,
          image: this.product.image,
          quantity: 1
        });
      }
      
      // Save updated cart
      localStorage.setItem('cart', JSON.stringify(cart));
      
      // Show success message
      this.showNotification('Product added to cart successfully!', 'success');
      
      // Try to sync with backend if user is authenticated
      const userToken = localStorage.getItem('userToken');
      if (userToken) {
        this.orderService.addToCartWithAuth({ 
          productId: this.product.id, 
          qty: 1 
        }, userToken).subscribe({
          next: () => console.log('Cart synced with backend'),
          error: (error) => console.error('Failed to sync cart:', error)
        });
      }
    }
  }

  goBack(): void {
    // Check if we came from admin dashboard
    const referrer = document.referrer;
    if (referrer.includes('admin-dashboard')) {
      this.router.navigate(['/admin-dashboard']);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }

  // Stock Management Methods
  getStockStatus(stock: number): string {
    if (stock === 0) return 'Out of Stock';
    if (stock < 10) return 'Low Stock';
    if (stock < 50) return 'Medium Stock';
    return 'In Stock';
  }

  getStockTextClass(stock: number): string {
    if (stock === 0) return 'text-danger fw-bold';
    if (stock < 10) return 'text-warning fw-bold';
    if (stock < 50) return 'text-info';
    return 'text-success';
  }

  getStockProgressClass(stock: number): string {
    if (stock === 0) return 'bg-danger';
    if (stock < 10) return 'bg-warning';
    if (stock < 50) return 'bg-info';
    return 'bg-success';
  }

  getStockPercentage(stock: number): number {
    const maxStock = 100;
    return Math.min((stock / maxStock) * 100, 100);
  }

  private getProductImage(category: string): string {
    const images = {
      'Electronics': 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&h=300&fit=crop',
      'Shoes': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=300&fit=crop',
      'Sports': 'https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=300&h=300&fit=crop',
      'Clothing': 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=300&fit=crop',
      'Books': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=300&fit=crop'
    };
    return images[category as keyof typeof images] || 'https://via.placeholder.com/300x300?text=Product';
  }

  private generateSKU(name: string): string {
    return name.replace(/\s+/g, '').toUpperCase().substring(0, 6) + Math.random().toString(36).substring(2, 5).toUpperCase();
  }

  // Notification system
  showNotification(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    if (isPlatformBrowser(this.platformId)) {
      const notification = document.createElement('div');
      notification.className = `alert alert-${type === 'error' ? 'danger' : type === 'info' ? 'info' : 'success'} notification`;
      notification.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'info' ? 'info-circle' : 'check-circle'}"></i>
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
        min-width: 300px;
        max-width: 400px;
      `;
      
      document.body.appendChild(notification);
      
      setTimeout(() => {
        notification.remove();
      }, 3000);
    }
  }
}
