import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { OrderService, CartItem as BackendCartItem } from '../services/order.service';
import { ProductService, Product } from '../services/product.service';
import { AuthService } from '../services/auth.service';

interface CartItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
  productId: number;
}

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './cart.html',
  styleUrls: ['./cart.css']
})
export class CartComponent implements OnInit {
  cartItems: CartItem[] = [];
  promoCode: string = '';
  promoMessage: string = '';
  promoMessageClass: string = '';
  
  // Calculations
  subtotal: number = 0;
  shippingCost: number = 0;
  tax: number = 0;
  discount: number = 0;
  total: number = 0;

  isLoading: boolean = false;
  userToken: string = '';
  isRemovingItem: boolean = false; // New flag for removing item

  constructor(
    private router: Router,
    private orderService: OrderService,
    private productService: ProductService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.loadUserData();
    this.loadCart();
  }

  loadUserData(): void {
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem('user');
      console.log('Cart component - loadUserData - userData from localStorage:', userData);
      if (userData) {
        const user = JSON.parse(userData);
        console.log('Cart component - Parsed user data:', user);
        this.userToken = user.access_token || user.accessToken || '';
        console.log('Cart component - Set userToken:', this.userToken ? 'present' : 'missing');
      }
    }
  }

  loadCart(): void {
    // Don't reload if we're in the middle of removing an item
    if (this.isRemovingItem) {
      console.log('Skipping cart reload - item removal in progress');
      return;
    }
    
    this.isLoading = true;
    console.log('Cart component - Starting loadCart');
    
    // Always load from localStorage first for immediate display
    this.loadCartFromLocalStorage();
    
    // If user is authenticated, try to sync with backend
    if (this.userToken) {
      console.log('Cart component - User authenticated, syncing with backend');
      this.orderService.getCartWithAuth(this.userToken).subscribe({
        next: (response) => {
          console.log('Cart component - Backend sync successful:', response);
          // If backend has data, merge it with localStorage data
          if (response.items && response.items.length > 0) {
            this.loadCartItemsWithProductDetails(response.items);
          }
        },
        error: (error) => {
          console.error('Cart component - Backend sync failed:', error);
          // Cart is already loaded from localStorage, so no problem
        }
      });
    } else {
      console.log('Cart component - No user token, using localStorage only');
    }
  }

  private loadCartFromLocalStorage(): void {
    if (isPlatformBrowser(this.platformId)) {
      const cartData = localStorage.getItem('cart');
      console.log('Cart component - Loading cart from localStorage:', cartData);
      if (cartData) {
        this.cartItems = JSON.parse(cartData);
        console.log('Cart component - Cart items loaded:', this.cartItems);
        this.calculateTotals();
      } else {
        console.log('Cart component - No cart data found in localStorage');
        this.cartItems = [];
        this.calculateTotals();
      }
    }
    this.isLoading = false;
  }

  private loadCartItemsWithProductDetails(backendItems: BackendCartItem[]): void {
    if (backendItems.length === 0) {
      this.cartItems = [];
      this.calculateTotals();
      this.isLoading = false;
      return;
    }

    // Load product details for each cart item
    const productPromises = backendItems.map(item => 
      this.productService.getProduct(item.productId).toPromise()
    );

    Promise.all(productPromises).then(products => {
      this.cartItems = backendItems.map((item, index) => {
        const product = products[index] as Product;
        return {
          id: item.id,
          productId: item.productId,
          name: product?.name || 'Unknown Product',
          price: product?.price || 0,
          image: product?.image || this.getProductImage(product?.category || 'Unknown'),
          quantity: item.qty,
          category: product?.category || 'Unknown'
        };
      });
      this.calculateTotals();
      this.isLoading = false;
    }).catch(error => {
      console.error('Error loading product details:', error);
      // Fallback to basic cart items without product details
      this.cartItems = backendItems.map(item => ({
        id: item.id,
        productId: item.productId,
        name: 'Product',
        price: 0,
        image: '/assets/images/placeholder.jpg',
        quantity: item.qty,
        category: 'Unknown'
      }));
      this.calculateTotals();
      this.isLoading = false;
    });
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

  calculateTotals(): void {
    // Calculate subtotal
    this.subtotal = this.cartItems.reduce((total, item) => {
      return total + (item.price * item.quantity);
    }, 0);

    // Calculate shipping (free over ₹4000, otherwise ₹499)
    this.shippingCost = this.subtotal >= 4000 ? 0 : 499;

    // Calculate tax (18% GST for India)
    this.tax = (this.subtotal - this.discount) * 0.18;

    // Calculate total
    this.total = this.subtotal + this.shippingCost + this.tax - this.discount;
  }

  formatPrice(price: number): string {
    return price.toLocaleString('en-IN');
  }

  increaseQuantity(item: CartItem): void {
    console.log('Increasing quantity for item:', item.name);
    
    // Update quantity in localStorage first for immediate feedback
    const cartItem = this.cartItems.find(cartItem => cartItem.id === item.id);
    if (cartItem) {
      cartItem.quantity += 1;
      console.log('Updated quantity to:', cartItem.quantity);
      
      // Save to localStorage
      this.saveCartToLocalStorage();
      
      // Recalculate totals
      this.calculateTotals();
      
      // Show notification
      this.showNotification('Quantity updated');
    }
    
    // If user is authenticated, try to sync with backend (optional)
    if (this.userToken) {
      console.log('User authenticated, syncing with backend');
      this.orderService.addToCartWithAuth({ productId: item.productId, qty: 1 }, this.userToken).subscribe({
        next: () => {
          console.log('Backend sync successful');
        },
        error: (error) => {
          console.error('Backend sync failed:', error);
          // Don't show error to user since localStorage update was successful
        }
      });
    }
  }

  decreaseQuantity(item: CartItem): void {
    console.log('Decreasing quantity for item:', item.name);
    
    if (item.quantity <= 1) {
      // Remove item if quantity would become 0
      this.removeItem(item.id);
      return;
    }

    // Update quantity in localStorage
    const cartItem = this.cartItems.find(cartItem => cartItem.id === item.id);
    if (cartItem) {
      cartItem.quantity -= 1;
      console.log('Updated quantity to:', cartItem.quantity);
      
      // Save to localStorage
      this.saveCartToLocalStorage();
      
      // Recalculate totals
      this.calculateTotals();
      
      // Show notification
      this.showNotification('Quantity updated');
    }
  }

  updateQuantity(item: CartItem, event: any): void {
    const newQuantity = parseInt(event.target.value);
    console.log('Updating quantity for item:', item.name, 'to:', newQuantity);
    
    if (newQuantity > 0 && newQuantity <= 99) {
      // Update quantity in localStorage
      const cartItem = this.cartItems.find(cartItem => cartItem.id === item.id);
      if (cartItem) {
        cartItem.quantity = newQuantity;
        console.log('Updated quantity to:', cartItem.quantity);
        
        // Save to localStorage
        this.saveCartToLocalStorage();
        
        // Recalculate totals
        this.calculateTotals();
        
        // Show notification
        this.showNotification('Quantity updated');
      }
    } else if (newQuantity === 0) {
      // Remove item if quantity is set to 0
      this.removeItem(item.id);
    } else {
      // Reset to previous value if invalid
      console.log('Invalid quantity, resetting to:', item.quantity);
      event.target.value = item.quantity;
      this.showNotification('Please enter a valid quantity (1-99)', 'error');
    }
  }

  removeItem(itemId: number): void {
    console.log('=== REMOVE ITEM DEBUG ===');
    console.log('Removing item with ID:', itemId);
    console.log('Type of itemId:', typeof itemId);
    console.log('Current cart items before removal:', this.cartItems);
    console.log('Cart items IDs:', this.cartItems.map(item => ({ id: item.id, type: typeof item.id, name: item.name })));
    
    // Set flag to prevent reloading
    this.isRemovingItem = true;
    
    // Check if item exists
    const itemToRemove = this.cartItems.find(item => item.id === itemId);
    console.log('Item to remove found:', itemToRemove);
    
    if (!itemToRemove) {
      console.error('Item not found in cart!');
      this.showNotification('Item not found in cart', 'error');
      this.isRemovingItem = false;
      return;
    }
    
    // Remove from cart items array
    const originalLength = this.cartItems.length;
    this.cartItems = this.cartItems.filter(item => item.id !== itemId);
    const newLength = this.cartItems.length;
    
    console.log('Cart items after removal:', this.cartItems);
    console.log('Items removed:', originalLength - newLength);
    
    // Save to localStorage
    this.saveCartToLocalStorage();
    
    // Recalculate totals
    this.calculateTotals();
    
    // Notify dashboard of cart change
    this.notifyDashboardOfCartChange();
    
    // Show notification
    this.showNotification('Item removed from cart');
    
    // Reset flag
    this.isRemovingItem = false;
    
    // If user is authenticated, also try to sync with backend (optional)
    if (this.userToken) {
      console.log('User authenticated, item removed from localStorage');
      // Note: Backend remove endpoint would be called here if available
    }
    
    console.log('=== END REMOVE ITEM DEBUG ===');
  }

  // Debug method to check cart state
  debugCart(): void {
    console.log('=== CART DEBUG ===');
    console.log('Cart items:', this.cartItems);
    console.log('Cart items length:', this.cartItems.length);
    console.log('localStorage cart data:', localStorage.getItem('cart'));
    console.log('Cart items details:', this.cartItems.map(item => ({
      id: item.id,
      type: typeof item.id,
      name: item.name,
      quantity: item.quantity,
      price: item.price
    })));
    
    // Show notification with cart info
    const cartInfo = `Cart has ${this.cartItems.length} items. Check console for details.`;
    this.showNotification(cartInfo, 'info');
    
    console.log('=== END CART DEBUG ===');
  }

  private saveCartToLocalStorage(): void {
    if (isPlatformBrowser(this.platformId)) {
      console.log('Saving cart to localStorage:', this.cartItems);
      localStorage.setItem('cart', JSON.stringify(this.cartItems));
      console.log('Cart saved successfully to localStorage');
    }
  }

  applyPromoCode(): void {
    const code = this.promoCode.trim().toUpperCase();
    
    // Sample promo codes
    const promoCodes: { [key: string]: { discount: number; message: string } } = {
      'SAVE10': { discount: 10, message: '10% discount applied!' },
      'SAVE20': { discount: 20, message: '20% discount applied!' },
      'FREESHIP': { discount: 0, message: 'Free shipping applied!' },
      'WELCOME': { discount: 15, message: 'Welcome discount applied!' }
    };

    if (promoCodes[code]) {
      const promo = promoCodes[code];
      if (code === 'FREESHIP') {
        this.shippingCost = 0;
        this.promoMessage = promo.message;
        this.promoMessageClass = 'text-success';
      } else {
        this.discount = (this.subtotal * promo.discount) / 100;
        this.promoMessage = promo.message;
        this.promoMessageClass = 'text-success';
      }
      this.calculateTotals();
      this.promoCode = '';
      this.showNotification(promo.message);
    } else {
      this.promoMessage = 'Invalid promo code';
      this.promoMessageClass = 'text-danger';
      this.showNotification('Invalid promo code', 'error');
    }

    // Clear message after 3 seconds
    setTimeout(() => {
      this.promoMessage = '';
    }, 3000);
  }

  proceedToCheckout(): void {
    if (this.cartItems.length === 0) {
      this.showNotification('Your cart is empty', 'error');
      return;
    }

    // Save cart data for checkout
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('checkoutData', JSON.stringify({
        items: this.cartItems,
        subtotal: this.subtotal,
        shipping: this.shippingCost,
        tax: this.tax,
        discount: this.discount,
        total: this.total
      }));
    }

    this.router.navigate(['/checkout']);
  }

  trackByItemId(index: number, item: CartItem): number {
    return item.id;
  }

  showNotification(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    if (isPlatformBrowser(this.platformId)) {
      const notification = document.createElement('div');
      notification.className = `alert alert-${type === 'error' ? 'danger' : 'success'} notification`;
      notification.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : 'check-circle'}"></i>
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
      
      setTimeout(() => {
        notification.remove();
      }, 3000);
    }
  }

  // Method to notify dashboard of cart changes
  private notifyDashboardOfCartChange(): void {
    if (isPlatformBrowser(this.platformId)) {
      // Dispatch a custom event to notify dashboard
      const event = new CustomEvent('cartUpdated', {
        detail: {
          itemCount: this.cartItems.reduce((total, item) => total + item.quantity, 0),
          cartItems: this.cartItems
        }
      });
      window.dispatchEvent(event);
    }
  }
}
