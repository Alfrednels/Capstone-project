import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProductService, Product } from '../services/product.service';
import { OrderService, Order } from '../services/order.service';
import { AuthService } from '../services/auth.service';

interface ProductWithImage extends Product {
  image: string;
  rating: number;
}

interface CartItem {
  id: number;
  productId?: number; // Optional for backward compatibility
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
}

interface OrderWithDetails extends Order {
  orderNumber: string;
  status: string;
  orderDate: string;
  product_name?: string;
  quantity?: number;
  product_price?: number;
  user_name?: string;
  user_email?: string;
  user_id?: number;
}

interface OrderItemWithDetails {
  productId: number;
  qty: number;
  priceAtPurchase: number;
  product_name?: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl:'./dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements OnInit {
  // User data
  userName: string = 'User';
  userToken: string = '';
  
  // Search
  searchTerm: string = '';
  
  // Products
  products: ProductWithImage[] = [];
  filteredProducts: ProductWithImage[] = [];
  
  // Cart
  cartItems: CartItem[] = [];
  cartItemCount: number = 0;
  cartTotal: number = 0;

  // Orders
  orders: OrderWithDetails[] = [];
  showOrders: boolean = false;

  // Product Details Modal
  selectedProduct: ProductWithImage | null = null;
  showProductModal: boolean = false;

  // Coupon functionality
  couponCode: string = '';
  couponMessage: string = '';
  couponMessageClass: string = '';
  couponApplied: boolean = false;
  appliedCoupon: any = null;
  discountAmount: number = 0;

  constructor(
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private productService: ProductService,
    private orderService: OrderService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadUserData();
    this.loadProducts();
    this.loadCart();
    this.loadOrders();
    
          // Listen for storage changes to refresh orders when new orders are placed
      if (isPlatformBrowser(this.platformId)) {
        console.log('Setting up event listeners for orders...');
        window.addEventListener('storage', (event) => {
          console.log('Storage event received:', event.key, event.newValue);
          if (event.key === 'orders') {
            console.log('Orders updated in localStorage, refreshing orders...');
            this.refreshOrders();
          }
        });
        
        // Also listen for custom events
        window.addEventListener('orderPlaced', (event: any) => {
          console.log('Order placed event received, refreshing orders...', event.detail);
          this.refreshOrders();
          
          // Show notification about the new order
          if (event.detail) {
            this.showNotification(`Order ${event.detail.orderNumber} placed successfully!`, 'success');
          }
        });
      }
  }

  loadUserData(): void {
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem('user');
      console.log('Dashboard - loadUserData - userData from localStorage:', userData);
      if (userData) {
        const user = JSON.parse(userData);
        console.log('Dashboard - Parsed user data:', user);
        this.userName = user.email?.split('@')[0] || 'User';
        this.userToken = user.access_token || user.accessToken || '';
        console.log('Dashboard - Set userName:', this.userName);
        console.log('Dashboard - Set userToken:', this.userToken ? 'present' : 'missing');
      } else {
        console.log('Dashboard - No user data found, redirecting to login');
        // Redirect to login if not authenticated
        this.router.navigate(['/login']);
      }
    }
  }

  loadProducts(): void {
    // Always load sample products for static display
    this.loadSampleProducts();
    
    // Try to load from API as well (optional)
    this.productService.getProducts().subscribe({
      next: (response) => {
        if (response.items && response.items.length > 0) {
          // If API has products, merge them with sample products
          const apiProducts = response.items.map(product => ({
            ...product,
            image: this.getProductImage(product.category),
            rating: this.getRandomRating()
          }));
          
          // Combine API products with sample products, avoiding duplicates
          const existingIds = new Set(this.products.map(p => p.id));
          const newProducts = apiProducts.filter(p => !existingIds.has(p.id));
          
          this.products = [...this.products, ...newProducts];
          this.filteredProducts = [...this.products];
        }
        // After loading products, update cart with product details
        this.updateCartWithProductDetails();
      },
      error: (error) => {
        console.error('Error loading products from API:', error);
        // Sample products are already loaded, so just update cart
        this.updateCartWithProductDetails();
      }
    });
  }

  private getProductImage(category: string): string {
    const images = {
      'Electronics': 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&h=300&fit=crop',
      'Shoes': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=300&fit=crop',
      'Sports': 'https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=300&h=300&fit=crop',
      'Clothing': 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=300&fit=crop',
      'Books': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=300&fit=crop',
      'Accessories': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&h=300&fit=crop',
      'Home & Garden': 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300&h=300&fit=crop',
      'Gaming': 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=300&h=300&fit=crop',
      'Fitness': 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=300&fit=crop'
    };
    return images[category as keyof typeof images] || 'https://via.placeholder.com/300x300?text=Product';
  }

  private getRandomRating(): number {
    return Math.floor(Math.random() * 2) + 4; // Random rating between 4-5
  }

  private loadSampleProducts(): void {
    this.products = [
      {
        id: 1,
        name: "Nike Air Max Running Shoes",
        description: "Comfortable running shoes with excellent cushioning and breathable design. Perfect for daily runs and athletic activities.",
        price: 2499,
        stock: 50,
        category: "Shoes",
        brand: "Nike",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=300&fit=crop",
        rating: 4.7
      },
      {
        id: 2,
        name: "iPhone 15 Pro",
        description: "Latest iPhone with advanced camera system and powerful A17 Pro chip. Experience cutting-edge technology.",
        price: 99999,
        stock: 25,
        category: "Electronics",
        brand: "Apple",
        image: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&h=300&fit=crop",
        rating: 4.8
      },
      {
        id: 3,
        name: "Professional Basketball",
        description: "High-quality basketball for indoor and outdoor courts. Official size and weight for competitive play.",
        price: 899,
        stock: 100,
        category: "Sports",
        brand: "Spalding",
        image: "https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=300&h=300&fit=crop",
        rating: 4.5
      },
      {
        id: 4,
        name: "Wireless Bluetooth Headphones",
        description: "Premium wireless headphones with noise cancellation and 30-hour battery life. Perfect for music lovers.",
        price: 1499,
        stock: 75,
        category: "Electronics",
        brand: "Sony",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop",
        rating: 4.6
      },
      {
        id: 5,
        name: "Adidas Ultraboost Running Shoes",
        description: "Revolutionary running shoes with responsive cushioning and energy return. Boost your performance.",
        price: 1899,
        stock: 40,
        category: "Shoes",
        brand: "Adidas",
        image: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=300&h=300&fit=crop",
        rating: 4.9
      },
      {
        id: 6,
        name: "Yoga Mat Premium",
        description: "Non-slip yoga mat with cushioning for comfortable practice. Perfect for yoga and fitness enthusiasts.",
        price: 599,
        stock: 120,
        category: "Sports",
        brand: "Lululemon",
        image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=300&h=300&fit=crop",
        rating: 4.4
      },
      {
        id: 7,
        name: "Smart Watch Series 8",
        description: "Advanced smartwatch with health monitoring, GPS, and cellular connectivity. Stay connected and healthy.",
        price: 29999,
        stock: 30,
        category: "Electronics",
        brand: "Apple",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&h=300&fit=crop",
        rating: 4.7
      },
      {
        id: 8,
        name: "Casual Denim Jacket",
        description: "Classic denim jacket with modern fit and comfortable design. Perfect for casual and semi-formal occasions.",
        price: 1299,
        stock: 60,
        category: "Clothing",
        brand: "Levi's",
        image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=300&fit=crop",
        rating: 4.3
      },
      {
        id: 9,
        name: "Gaming Laptop Pro",
        description: "High-performance gaming laptop with RTX graphics and fast refresh rate. Dominate your games.",
        price: 89999,
        stock: 15,
        category: "Electronics",
        brand: "ASUS",
        image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=300&h=300&fit=crop",
        rating: 4.8
      },
      {
        id: 10,
        name: "Fitness Tracker",
        description: "Advanced fitness tracker with heart rate monitoring and sleep tracking. Track your health goals.",
        price: 2499,
        stock: 80,
        category: "Electronics",
        brand: "Fitbit",
        image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=300&fit=crop",
        rating: 4.5
      },
      {
        id: 11,
        name: "Running Shorts",
        description: "Lightweight and breathable running shorts with built-in liner. Perfect for workouts and runs.",
        price: 799,
        stock: 90,
        category: "Clothing",
        brand: "Under Armour",
        image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=300&fit=crop",
        rating: 4.2
      },
      {
        id: 12,
        name: "Tennis Racket Pro",
        description: "Professional tennis racket with perfect balance and control. Improve your game.",
        price: 3999,
        stock: 35,
        category: "Sports",
        brand: "Wilson",
        image: "https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=300&h=300&fit=crop",
        rating: 4.6
      },
      {
        id: 13,
        name: "Wireless Gaming Mouse",
        description: "High-precision gaming mouse with customizable RGB lighting and programmable buttons.",
        price: 3499,
        stock: 45,
        category: "Electronics",
        brand: "Logitech",
        image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=300&h=300&fit=crop",
        rating: 4.7
      },
      {
        id: 14,
        name: "Premium Coffee Maker",
        description: "Automatic coffee maker with programmable settings and built-in grinder. Start your day right.",
        price: 8999,
        stock: 20,
        category: "Home & Garden",
        brand: "Breville",
        image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300&h=300&fit=crop",
        rating: 4.9
      },
      {
        id: 15,
        name: "Wireless Earbuds",
        description: "True wireless earbuds with active noise cancellation and 24-hour battery life.",
        price: 1899,
        stock: 65,
        category: "Electronics",
        brand: "Samsung",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&h=300&fit=crop",
        rating: 4.4
      },
      {
        id: 16,
        name: "Hiking Boots",
        description: "Waterproof hiking boots with excellent traction and ankle support for outdoor adventures.",
        price: 3299,
        stock: 30,
        category: "Shoes",
        brand: "Merrell",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&h=300&fit=crop",
        rating: 4.6
      }
    ];
    this.filteredProducts = [...this.products];
  }

  loadCart(): void {
    if (!this.userToken) {
      console.warn('No user token available, loading from localStorage');
      this.loadCartFromLocalStorage();
      return;
    }

    // Load cart from backend API with authentication
    this.orderService.getCartWithAuth(this.userToken).subscribe({
      next: (response) => {
        // Convert backend cart items to frontend format
        this.cartItems = response.items.map(item => ({
          id: item.id,
          name: 'Product', // Will be updated when we load product details
          price: 0, // Will be updated when we load product details
          image: '/assets/images/placeholder.jpg',
          quantity: item.qty,
          category: 'Unknown'
        }));
        this.updateCartStats();
        // Update cart with product details after loading products
        this.updateCartWithProductDetails();
      },
      error: (error) => {
        console.error('Error loading cart from API:', error);
        // Fallback to localStorage if API fails
        this.loadCartFromLocalStorage();
      }
    });
  }

  private updateCartWithProductDetails(): void {
    // Update cart items with product details from loaded products
    this.cartItems = this.cartItems.map(cartItem => {
      // Try to match by productId first, then by id
      const product = this.products.find(p => p.id === cartItem.productId || p.id === cartItem.id);
      if (product) {
        return {
          ...cartItem,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          productId: product.id // Ensure productId is set correctly
        };
      }
      return cartItem;
    });
    this.updateCartStats();
  }

  private loadCartFromLocalStorage(): void {
    if (isPlatformBrowser(this.platformId)) {
      const cartData = localStorage.getItem('cart');
      console.log('Loading cart from localStorage:', cartData);
      if (cartData) {
        this.cartItems = JSON.parse(cartData);
        console.log('Cart items loaded:', this.cartItems);
        this.updateCartStats();
      } else {
        console.log('No cart data found in localStorage');
        this.cartItems = [];
        this.updateCartStats();
      }
    }
  }

  updateCartStats(): void {
    this.cartItemCount = this.cartItems.reduce((total, item) => total + item.quantity, 0);
    this.cartTotal = this.cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  saveCart(): void {
    if (isPlatformBrowser(this.platformId)) {
      console.log('Saving cart to localStorage:', this.cartItems);
      localStorage.setItem('cart', JSON.stringify(this.cartItems));
      console.log('Cart saved successfully');
    }
  }

  onSearch(): void {
    this.filterProducts();
  }

  filterProducts(): void {
    let filtered = [...this.products];

    // Search filter
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchLower) ||
        product.description.toLowerCase().includes(searchLower) ||
        product.category.toLowerCase().includes(searchLower)
      );
    }

    this.filteredProducts = filtered;
  }

  addToCart(product: ProductWithImage): void {
    console.log('Dashboard - addToCart called for product:', product.name);
    
    // Always add to localStorage first for immediate feedback
    this.addToCartLocalStorage(product);
    
    // If user is authenticated, also try to sync with backend
    if (this.userToken) {
      console.log('Dashboard - User authenticated, syncing with backend');
      this.orderService.addToCartWithAuth({ productId: product.id, qty: 1 }, this.userToken).subscribe({
        next: (response) => {
          console.log('Dashboard - Backend sync successful:', response);
        },
        error: (error) => {
          console.error('Dashboard - Backend sync failed:', error);
          // Cart is already saved to localStorage, so no problem
        }
      });
    } else {
      console.log('Dashboard - No user token, using localStorage only');
    }
  }

  private addToCartLocalStorage(product: ProductWithImage): void {
    console.log('Adding product to localStorage cart:', product);
    const existingItem = this.cartItems.find(item => item.id === product.id);
    
    if (existingItem) {
      existingItem.quantity += 1;
      console.log('Updated existing item quantity:', existingItem);
    } else {
      const newItem = {
        id: product.id,
        productId: product.id, // Set productId for consistency
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1,
        category: product.category
      };
      this.cartItems.push(newItem);
      console.log('Added new item to cart:', newItem);
    }
    
    this.updateCartStats();
    this.saveCart();
    console.log('Current cart items:', this.cartItems);
    
    // Add visual feedback to cart badge
    this.addCartBadgeAnimation();
    
    this.showNotification(`${product.name} added to cart!`);
  }

  private addCartBadgeAnimation(): void {
    if (isPlatformBrowser(this.platformId)) {
      const cartBadge = document.querySelector('.cart-badge');
      if (cartBadge) {
        cartBadge.classList.add('updated');
        setTimeout(() => {
          cartBadge.classList.remove('updated');
        }, 600);
      }
    }
  }

  removeFromCart(productId: number): void {
    this.cartItems = this.cartItems.filter(item => item.id !== productId);
    this.updateCartStats();
    this.saveCart();
    this.showNotification('Item removed from cart');
  }

  updateCartItemQuantity(productId: number, newQuantity: number): void {
    const item = this.cartItems.find(item => item.id === productId);
    if (item) {
      if (newQuantity <= 0) {
        this.removeFromCart(productId);
      } else {
        item.quantity = newQuantity;
        this.updateCartStats();
        this.saveCart();
      }
    }
  }

  viewProduct(product: ProductWithImage): void {
    this.router.navigate(['/product', product.id]);
  }

  closeProductModal(): void {
    this.showProductModal = false;
    this.selectedProduct = null;
  }

  addToCartFromModal(): void {
    if (this.selectedProduct) {
      this.addToCart(this.selectedProduct);
      this.closeProductModal();
    }
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('user');
      localStorage.removeItem('cart');
      this.router.navigate(['/login']);
    }
  }

  formatPrice(price: number): string {
    return price.toLocaleString('en-IN');
  }

  loadOrders(): void {
    console.log('loadOrders called, userToken:', this.userToken ? 'present' : 'missing');
    if (!this.userToken) {
      console.warn('No user token available, loading from localStorage');
      this.loadOrdersFromLocalStorage();
      return;
    }

    // Load orders from backend API with authentication
    this.orderService.getOrderHistoryWithAuth(this.userToken).subscribe({
      next: (response) => {
        this.orders = response.orders.map(order => ({
          ...order,
          orderNumber: `ORD-${order.id}`,
          status: order.status,
          orderDate: new Date().toISOString() // Backend doesn't provide date, using current date
        }));
        // Sort orders by date (newest first)
        this.orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
      },
      error: (error) => {
        console.error('Error loading orders from API:', error);
        // Fallback to localStorage if API fails
        this.loadOrdersFromLocalStorage();
      }
    });
  }

  private loadOrdersFromLocalStorage(): void {
    if (isPlatformBrowser(this.platformId)) {
      const ordersData = localStorage.getItem('orders');
      console.log('Loading orders from localStorage:', ordersData);
      if (ordersData) {
        try {
          this.orders = JSON.parse(ordersData);
          console.log('Parsed orders:', this.orders);
          // Sort orders by date (newest first)
          this.orders.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
          console.log('Sorted orders:', this.orders);
        } catch (error) {
          console.error('Error parsing orders from localStorage:', error);
          this.orders = [];
        }
      } else {
        console.log('No orders found in localStorage');
        this.orders = [];
      }
    }
  }

  toggleOrders(): void {
    this.showOrders = !this.showOrders;
    // Refresh orders when opening the orders section
    if (this.showOrders) {
      this.refreshOrders();
    }
  }

  refreshOrders(): void {
    console.log('Refreshing orders...');
    this.loadOrders();
  }

  forceRefreshOrders(): void {
    console.log('Force refreshing orders...');
    this.loadOrdersFromLocalStorage();
    this.showNotification('Orders refreshed!', 'success');
  }

  viewOrderDetails(order: OrderWithDetails): void {
    // Create a detailed order information modal
    const orderInfo = `
      <div class="order-details-modal">
        <h4>Order Details</h4>
        <div class="row">
          <div class="col-md-6">
            <p><strong>Order Number:</strong> ${order.orderNumber || 'Order #' + order.id}</p>
            <p><strong>Order Date:</strong> ${this.formatDate(order.orderDate)}</p>
            <p><strong>Status:</strong> <span class="badge ${this.getOrderStatusClass(order.status)}">${order.status || 'Processing'}</span></p>
            <p><strong>Payment ID:</strong> ${order.paymentId || 'N/A'}</p>
          </div>
          <div class="col-md-6">
            <p><strong>Total Amount:</strong> ₹${this.formatPrice(order.totalAmount || 0)}</p>
            <p><strong>Items:</strong> ${order.items ? order.items.length : 1}</p>
            <p><strong>Customer:</strong> ${order.user_name || 'N/A'}</p>
            <p><strong>Email:</strong> ${order.user_email || 'N/A'}</p>
          </div>
        </div>
        
        <div class="order-items-details mt-3">
          <h5>Order Items</h5>
          ${this.getOrderItemsHTML(order)}
        </div>
      </div>
    `;
    
    // Create and show modal
    const modal = document.createElement('div');
    modal.className = 'modal fade show';
    modal.style.display = 'block';
    modal.style.backgroundColor = 'rgba(0,0,0,0.5)';
    modal.innerHTML = `
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              <i class="fas fa-receipt me-2"></i>
              Order Details
            </h5>
            <button type="button" class="btn-close" onclick="this.closest('.modal').remove()"></button>
          </div>
          <div class="modal-body">
            ${orderInfo}
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Remove modal when clicking outside
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
      }
    });
  }

  private getOrderItemsHTML(order: OrderWithDetails): string {
    if (order.items && order.items.length > 0) {
      return order.items.map((item: any) => `
        <div class="order-item-detail">
          <div class="item-info">
            <h6>${item.product_name || 'Product'}</h6>
            <p>Quantity: ${item.qty || 0} | Price: ₹${this.formatPrice(item.priceAtPurchase || 0)}</p>
          </div>
          <div class="item-total">
            ₹${this.formatPrice((item.priceAtPurchase || 0) * (item.qty || 0))}
          </div>
        </div>
      `).join('');
    } else {
      return `
        <div class="order-item-detail">
          <div class="item-info">
            <h6>${order.product_name || 'Product'}</h6>
            <p>Quantity: ${order.quantity || 0} | Price: ₹${this.formatPrice(order.product_price || 0)}</p>
          </div>
          <div class="item-total">
            ₹${this.formatPrice((order.product_price || 0) * (order.quantity || 0))}
          </div>
        </div>
      `;
    }
  }

  getOrderStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'processing':
      case 'placed':
        return 'badge bg-warning';
      case 'paid':
      case 'shipped':
      case 'delivered':
        return 'badge bg-info';
      case 'delivered':
        return 'badge bg-success';
      case 'cancelled':
        return 'badge bg-danger';
      default:
        return 'badge bg-secondary';
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  showNotification(message: string, type: 'success' | 'error' = 'success'): void {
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

  // Coupon methods
  applyCoupon(): void {
    if (!this.couponCode.trim()) {
      this.couponMessage = 'Please enter a coupon code';
      this.couponMessageClass = 'text-danger';
      return;
    }

    const couponCode = this.couponCode.trim().toUpperCase();
    
    // Available coupons
    const availableCoupons = {
      'WELCOME10': { type: 'percentage', value: 10, minAmount: 1000 },
      'SAVE20': { type: 'percentage', value: 20, minAmount: 2000 },
      'FLAT500': { type: 'fixed', value: 500, minAmount: 1000 },
      'FLAT1000': { type: 'fixed', value: 1000, minAmount: 3000 },
      'FREESHIP': { type: 'freeshipping', value: 0, minAmount: 500 }
    };

    const coupon = availableCoupons[couponCode as keyof typeof availableCoupons];

    if (!coupon) {
      this.couponMessage = 'Invalid coupon code';
      this.couponMessageClass = 'text-danger';
      return;
    }

    if (this.cartTotal < coupon.minAmount) {
      this.couponMessage = `Minimum order amount of ₹${this.formatPrice(coupon.minAmount)} required`;
      this.couponMessageClass = 'text-danger';
      return;
    }

    // Calculate discount
    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = (this.cartTotal * coupon.value) / 100;
    } else if (coupon.type === 'fixed') {
      discount = coupon.value;
    } else if (coupon.type === 'freeshipping') {
      discount = 0; // Will be applied during checkout
    }

    this.discountAmount = discount;
    this.appliedCoupon = { ...coupon, code: couponCode };
    this.couponApplied = true;
    this.couponMessage = `Coupon applied! ${coupon.type === 'percentage' ? coupon.value + '%' : '₹' + this.formatPrice(coupon.value)} discount`;
    this.couponMessageClass = 'text-success';
    
    this.showNotification(`Coupon ${couponCode} applied successfully!`);
  }

  removeCoupon(): void {
    this.couponCode = '';
    this.couponMessage = '';
    this.couponMessageClass = '';
    this.couponApplied = false;
    this.appliedCoupon = null;
    this.discountAmount = 0;
    this.showNotification('Coupon removed');
  }

  getDiscountedTotal(): number {
    return Math.max(0, this.cartTotal - this.discountAmount);
  }

  deleteOrder(orderId: number): void {
    if (confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      // Remove the order from the orders array
      this.orders = this.orders.filter(order => order.id !== orderId);
      
      // Update localStorage
      localStorage.setItem('orders', JSON.stringify(this.orders));
      
      // Show success notification
      this.showNotification('Order deleted successfully!');
    }
  }


}
