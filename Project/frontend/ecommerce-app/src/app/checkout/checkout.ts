import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { OrderService } from '../services/order.service';

interface CartItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
  category: string;
}

interface ShippingInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
}

interface PaymentInfo {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardName: string;
}

interface PaymentMethod {
  type: 'card' | 'cod';
  selected: boolean;
}

interface OrderSummary {
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrls: ['./checkout.css']
})
export class CheckoutComponent implements OnInit {
  orderItems: CartItem[] = [];
  orderSummary: OrderSummary = {
    subtotal: 0,
    shipping: 0,
    tax: 0,
    discount: 0,
    total: 0
  };

  shippingInfo: ShippingInfo = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: ''
  };

  paymentInfo: PaymentInfo = {
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardName: ''
  };

  paymentMethod: PaymentMethod = {
    type: 'card',
    selected: true
  };

  orderNotes: string = '';
  isProcessing: boolean = false;
  
  // Coupon functionality
  couponCode: string = '';
  couponMessage: string = '';
  couponMessageClass: string = '';
  couponApplied: boolean = false;
  appliedCoupon: any = null;

  constructor(
    private router: Router,
    private orderService: OrderService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.loadCheckoutData();
    this.loadUserData();
  }

  loadCheckoutData(): void {
    if (isPlatformBrowser(this.platformId)) {
      const checkoutData = localStorage.getItem('checkoutData');
      if (checkoutData) {
        const data = JSON.parse(checkoutData);
        this.orderItems = data.items || [];
        this.orderSummary = {
          subtotal: data.subtotal || 0,
          shipping: data.shipping || 0,
          tax: data.tax || 0,
          discount: data.discount || 0,
          total: data.total || 0
        };
        
        // Check if there are items to checkout
        if (this.orderItems.length === 0) {
          this.showNotification('Your cart is empty. Please add items before checkout.', 'error');
          setTimeout(() => {
            this.router.navigate(['/cart']);
          }, 2000);
        }
      } else {
        // Try to load from cart if no checkout data
        const cartData = localStorage.getItem('cart');
        if (cartData) {
          const cart = JSON.parse(cartData);
          if (cart.items && cart.items.length > 0) {
            // Convert cart items to checkout format
            this.orderItems = cart.items.map((item: any) => ({
              id: item.id,
              name: item.name,
              price: item.price,
              image: item.image,
              quantity: item.quantity,
              category: item.category
            }));
            
            // Calculate order summary
            this.calculateOrderSummary();
          } else {
            this.showNotification('Your cart is empty. Please add items before checkout.', 'error');
            setTimeout(() => {
              this.router.navigate(['/cart']);
            }, 2000);
          }
        } else {
          this.showNotification('No items to checkout. Please add items to your cart first.', 'error');
          setTimeout(() => {
            this.router.navigate(['/cart']);
          }, 2000);
        }
      }
    }
  }

  calculateOrderSummary(): void {
    const subtotal = this.orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal >= 4000 ? 0 : 499; // Free shipping over ₹4000
    const tax = subtotal * 0.18; // 18% GST
    const discount = 0;
    const total = subtotal + shipping + tax - discount;
    
    this.orderSummary = {
      subtotal,
      shipping,
      tax,
      discount,
      total
    };
  }

  loadUserData(): void {
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        this.shippingInfo.email = user.email || '';
        this.shippingInfo.firstName = user.name?.split(' ')[0] || '';
        this.shippingInfo.lastName = user.name?.split(' ').slice(1).join(' ') || '';
      } else {
        // User is not logged in, show a notification
        this.showNotification('You are not logged in. You can still place an order, but you won\'t be able to track it online.', 'info');
      }
    }
  }

  formatPrice(price: number): string {
    return price.toLocaleString('en-IN');
  }

  generateOrderId(): string {
    // Generate a random 8-digit number
    const randomNum = Math.floor(Math.random() * 90000000) + 10000000; // 8 digits
    return `ORD-${randomNum}`;
  }

  applyCoupon(): void {
    const code = this.couponCode.trim().toUpperCase();
    
    // Sample coupon codes
    const coupons: { [key: string]: { discount: number; message: string; type: 'percentage' | 'fixed' } } = {
      'SAVE10': { discount: 10, message: '10% discount applied!', type: 'percentage' },
      'SAVE20': { discount: 20, message: '20% discount applied!', type: 'percentage' },
      'SAVE500': { discount: 500, message: '₹500 discount applied!', type: 'fixed' },
      'SAVE1000': { discount: 1000, message: '₹1000 discount applied!', type: 'fixed' },
      'WELCOME': { discount: 15, message: 'Welcome discount applied!', type: 'percentage' },
      'FREESHIP': { discount: 0, message: 'Free shipping applied!', type: 'percentage' }
    };

    if (coupons[code]) {
      const coupon = coupons[code];
      
      if (code === 'FREESHIP') {
        this.orderSummary.shipping = 0;
        this.couponMessage = coupon.message;
        this.couponMessageClass = 'text-success';
        this.couponApplied = true;
        this.appliedCoupon = coupon;
      } else {
        if (coupon.type === 'percentage') {
          this.orderSummary.discount = (this.orderSummary.subtotal * coupon.discount) / 100;
        } else {
          this.orderSummary.discount = Math.min(coupon.discount, this.orderSummary.subtotal);
        }
        
        this.couponMessage = coupon.message;
        this.couponMessageClass = 'text-success';
        this.couponApplied = true;
        this.appliedCoupon = coupon;
      }
      
      this.calculateTotal();
      this.couponCode = '';
    } else {
      this.couponMessage = 'Invalid coupon code';
      this.couponMessageClass = 'text-danger';
      this.couponApplied = false;
      this.appliedCoupon = null;
    }

    // Clear message after 3 seconds
    setTimeout(() => {
      this.couponMessage = '';
    }, 3000);
  }

  removeCoupon(): void {
    this.orderSummary.discount = 0;
    this.orderSummary.shipping = this.orderSummary.subtotal >= 4000 ? 0 : 499; // Reset shipping
    this.couponApplied = false;
    this.appliedCoupon = null;
    this.couponMessage = '';
    this.calculateTotal();
  }

  calculateTotal(): void {
    // Recalculate tax after discount
    this.orderSummary.tax = (this.orderSummary.subtotal - this.orderSummary.discount) * 0.18;
    
    // Add COD charge if COD is selected
    const codCharge = this.paymentMethod.type === 'cod' ? 50 : 0;
    
    // Calculate total
    this.orderSummary.total = this.orderSummary.subtotal + this.orderSummary.shipping + this.orderSummary.tax - this.orderSummary.discount + codCharge;
  }

  isFormValid(): boolean {
    // Check shipping information
    const shippingValid = 
      this.shippingInfo.firstName.trim() !== '' &&
      this.shippingInfo.lastName.trim() !== '' &&
      this.shippingInfo.email.trim() !== '' &&
      this.shippingInfo.phone.trim() !== '' &&
      this.shippingInfo.address.trim() !== '' &&
      this.shippingInfo.city.trim() !== '' &&
      this.shippingInfo.state.trim() !== '' &&
      this.shippingInfo.zipCode.trim() !== '';

    // Check payment information based on selected method
    let paymentValid = true;
    if (this.paymentMethod.type === 'card') {
      paymentValid = 
        this.paymentInfo.cardNumber.trim() !== '' &&
        this.paymentInfo.expiryDate.trim() !== '' &&
        this.paymentInfo.cvv.trim() !== '' &&
        this.paymentInfo.cardName.trim() !== '';
    }

    // Check email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const emailValid = emailRegex.test(this.shippingInfo.email);

    return shippingValid && paymentValid && emailValid;
  }

  validateCardNumber(cardNumber: string): boolean {
    // Remove spaces and check if it's a valid card number
    const cleanNumber = cardNumber.replace(/\s/g, '');
    return /^\d{13,19}$/.test(cleanNumber);
  }

  validateExpiryDate(expiryDate: string): boolean {
    // Check MM/YY format
    const regex = /^(0[1-9]|1[0-2])\/([0-9]{2})$/;
    if (!regex.test(expiryDate)) return false;

    const [month, year] = expiryDate.split('/');
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;

    const expYear = parseInt(year);
    const expMonth = parseInt(month);

    if (expYear < currentYear) return false;
    if (expYear === currentYear && expMonth < currentMonth) return false;

    return true;
  }

  validateCVV(cvv: string): boolean {
    return /^\d{3,4}$/.test(cvv);
  }

  placeOrder(): void {
    if (!this.isFormValid()) {
      this.showNotification('Please fill in all required fields correctly', 'error');
      return;
    }

    // Validate payment details only for card payment
    if (this.paymentMethod.type === 'card') {
      if (!this.validateCardNumber(this.paymentInfo.cardNumber)) {
        this.showNotification('Please enter a valid card number', 'error');
        return;
      }

      if (!this.validateExpiryDate(this.paymentInfo.expiryDate)) {
        this.showNotification('Please enter a valid expiry date (MM/YY)', 'error');
        return;
      }

      if (!this.validateCVV(this.paymentInfo.cvv)) {
        this.showNotification('Please enter a valid CVV', 'error');
        return;
      }
    }

    this.isProcessing = true;
    console.log('Placing order with items:', this.orderItems);

    // Get user token for authenticated checkout
    let userToken = '';
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        userToken = user.access_token || user.accessToken || '';
      }
    }

    // Try backend checkout first, then fallback to local processing
    if (userToken) {
      console.log('Attempting authenticated checkout with token:', userToken);
      this.orderService.checkoutWithAuth(userToken).subscribe({
        next: (response) => {
          console.log('Backend checkout successful:', response);
          this.isProcessing = false;
          this.processOrderSuccess(response);
        },
        error: (error) => {
          console.error('Backend checkout failed:', error);
          this.isProcessing = false;
          
          // Show user-friendly error message
          let errorMessage = 'Unable to process order through server. ';
          if (error.status === 401) {
            errorMessage += 'Please login again.';
          } else if (error.status === 400) {
            errorMessage += 'Cart is empty or invalid.';
          } else if (error.status === 402) {
            errorMessage += 'Payment processing failed.';
          } else {
            errorMessage += 'Processing order locally instead.';
          }
          
          this.showNotification(errorMessage, 'error');
          
          // Fallback to local order processing after a short delay
          setTimeout(() => {
            this.processOrderLocally();
          }, 2000);
        }
      });
    } else {
      console.log('No user token available, processing order locally');
      this.isProcessing = false;
      this.showNotification('Processing order locally (offline mode)', 'info');
      this.processOrderLocally();
    }
  }

  private processOrderLocally(): void {
    // Generate unique order ID
    const orderNumber = this.generateOrderId();
    
    // Create order object for local storage
    const order = {
      id: Date.now(), // Use timestamp as ID
      orderNumber: orderNumber,
      backendOrderId: null,
      paymentId: `PAY-${Date.now()}`,
      totalAmount: this.orderSummary.total,
      status: 'Processing',
      items: this.orderItems.map(item => ({
        productId: item.id,
        qty: item.quantity,
        priceAtPurchase: item.price,
        product_name: item.name
      })),
      summary: this.orderSummary,
      shipping: this.shippingInfo,
      payment: {
        method: this.paymentMethod.type,
        cardNumber: this.paymentMethod.type === 'card' ? this.paymentInfo.cardNumber.slice(-4) : null,
        cardName: this.paymentMethod.type === 'card' ? this.paymentInfo.cardName : null
      },
      notes: this.orderNotes,
      orderDate: new Date().toISOString(),
      user_name: `${this.shippingInfo.firstName} ${this.shippingInfo.lastName}`,
      user_email: this.shippingInfo.email,
      user_id: this.getUserId()
    };

    // Save order to localStorage (this will be visible in admin dashboard)
    if (isPlatformBrowser(this.platformId)) {
      console.log('Saving order to localStorage:', order);
      const orders = JSON.parse(localStorage.getItem('orders') || '[]');
      orders.push(order);
      localStorage.setItem('orders', JSON.stringify(orders));
      console.log('Order saved to localStorage, total orders:', orders.length);
      
      // Also save to a separate admin orders list
      const adminOrders = JSON.parse(localStorage.getItem('adminOrders') || '[]');
      adminOrders.push(order);
      localStorage.setItem('adminOrders', JSON.stringify(adminOrders));
      
      // Clear cart and checkout data
      localStorage.removeItem('cart');
      localStorage.removeItem('checkoutData');
      
      // Dispatch custom event to notify other components about the new order
      console.log('Dispatching orderPlaced event');
      window.dispatchEvent(new CustomEvent('orderPlaced', { detail: order }));
    }

    this.showOrderConfirmation(orderNumber, order.paymentId);
  }

  private getUserId(): number {
    if (isPlatformBrowser(this.platformId)) {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        return user.id || 1; // Default to 1 if no user ID
      }
    }
    return 1; // Default user ID
  }

  processOrderSuccess(response: any): void {
    // Generate unique order ID
    const orderNumber = this.generateOrderId();
    
    // Create order object
    const order = {
      id: response.orderId || Date.now(),
      orderNumber: orderNumber,
      backendOrderId: response.orderId,
      paymentId: response.paymentId,
      totalAmount: this.orderSummary.total,
      status: 'Processing',
      items: this.orderItems.map(item => ({
        productId: item.id,
        qty: item.quantity,
        priceAtPurchase: item.price,
        product_name: item.name
      })),
      summary: this.orderSummary,
      shipping: this.shippingInfo,
      payment: {
        method: this.paymentMethod.type,
        cardNumber: this.paymentMethod.type === 'card' ? this.paymentInfo.cardNumber.slice(-4) : null,
        cardName: this.paymentMethod.type === 'card' ? this.paymentInfo.cardName : null
      },
      notes: this.orderNotes,
      orderDate: new Date().toISOString(),
      user_name: `${this.shippingInfo.firstName} ${this.shippingInfo.lastName}`,
      user_email: this.shippingInfo.email,
      user_id: this.getUserId()
    };

    // Save order to localStorage (in a real app, this would go to a database)
    if (isPlatformBrowser(this.platformId)) {
      console.log('Saving order to localStorage (success):', order);
      const orders = JSON.parse(localStorage.getItem('orders') || '[]');
      orders.push(order);
      localStorage.setItem('orders', JSON.stringify(orders));
      console.log('Order saved to localStorage (success), total orders:', orders.length);
      
      // Also save to admin orders for admin dashboard
      const adminOrders = JSON.parse(localStorage.getItem('adminOrders') || '[]');
      adminOrders.push(order);
      localStorage.setItem('adminOrders', JSON.stringify(adminOrders));
      
      // Clear cart and checkout data
      localStorage.removeItem('cart');
      localStorage.removeItem('checkoutData');
      
      // Dispatch custom event to notify other components about the new order
      console.log('Dispatching orderPlaced event (success)');
      window.dispatchEvent(new CustomEvent('orderPlaced', { detail: order }));
    }

    this.showOrderConfirmation(orderNumber, response.paymentId);
  }

  showOrderConfirmation(orderNumber: string, paymentId: string): void {
    if (isPlatformBrowser(this.platformId)) {
      const paymentMethodText = this.paymentMethod.type === 'cod' ? 'Cash on Delivery' : 'Credit/Debit Card';
      const modal = document.createElement('div');
      modal.className = 'order-confirmation-modal';
      modal.innerHTML = `
        <div class="modal-content" style="background: white; border-radius: 12px; padding: 0; max-width: 500px; width: 90%; box-shadow: 0 10px 30px rgba(0,0,0,0.3);">
          <div class="modal-header" style="background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 20px; border-radius: 12px 12px 0 0; text-align: center;">
            <i class="fas fa-check-circle" style="font-size: 3rem; margin-bottom: 10px;"></i>
            <h4 style="margin: 0; font-weight: 600;">Order Placed Successfully!</h4>
          </div>
          <div class="modal-body" style="padding: 30px 20px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <p style="font-size: 1.1rem; color: #666; margin-bottom: 20px;">Your order has been placed successfully and is being processed.</p>
            </div>
            
            <div style="background: #f8f9fa; border-radius: 8px; padding: 15px; margin-bottom: 20px;">
              <div style="margin-bottom: 10px;">
                <strong>Order ID:</strong> 
                <span style="font-family: monospace; background: #e9ecef; padding: 4px 8px; border-radius: 4px; margin-left: 5px;">${orderNumber}</span>
              </div>
              <div style="margin-bottom: 10px;">
                <strong>Payment ID:</strong> 
                <span style="font-family: monospace; background: #e9ecef; padding: 4px 8px; border-radius: 4px; margin-left: 5px;">${paymentId}</span>
              </div>
              <div>
                <strong>Payment Method:</strong> ${paymentMethodText}
              </div>
            </div>
            
            <div style="background: #e7f3ff; border-left: 4px solid #007bff; padding: 15px; border-radius: 4px;">
              <p style="margin: 0; color: #0056b3;">
                <i class="fas fa-info-circle"></i>
                <strong>Important:</strong> Please save your Order ID for tracking your order. You will receive a confirmation email shortly.
              </p>
            </div>
          </div>
          <div class="modal-footer" style="padding: 20px; text-align: center; border-top: 1px solid #dee2e6;">
            <button class="btn btn-primary" onclick="this.closest('.order-confirmation-modal').remove(); window.location.href='/dashboard';" style="padding: 12px 30px; font-size: 1.1rem; border-radius: 8px; background: linear-gradient(135deg, #007bff, #0056b3); border: none; color: white; cursor: pointer; transition: all 0.3s ease;">
              <i class="fas fa-shopping-cart me-2"></i>
              Continue Shopping
            </button>
          </div>
        </div>
      `;
      
      modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.6);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 9999;
        animation: fadeIn 0.3s ease-out;
      `;
      
      // Add CSS animation
      const style = document.createElement('style');
      style.textContent = `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .order-confirmation-modal .modal-content {
          animation: slideInUp 0.3s ease-out;
        }
        @keyframes slideInUp {
          from { transform: translateY(50px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `;
      document.head.appendChild(style);
      
      document.body.appendChild(modal);
      
      // Close modal when clicking outside
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.remove();
        }
      });
      
      // Auto-close after 10 seconds
      setTimeout(() => {
        if (document.body.contains(modal)) {
          modal.remove();
          this.router.navigate(['/dashboard']);
        }
      }, 10000);
    }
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
      }, 4000);
    }
  }
}
