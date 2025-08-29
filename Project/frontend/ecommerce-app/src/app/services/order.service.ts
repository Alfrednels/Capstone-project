import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CartItem {
  id: number;
  productId: number;
  qty: number;
}

export interface OrderItem {
  productId: number;
  qty: number;
  priceAtPurchase: number;
  product_name?: string;
}

export interface Order {
  id: number;
  totalAmount: number;
  status: string;
  paymentId: string;
  items: OrderItem[];
  user_name?: string;
  user_email?: string;
  user_id?: number;
  product_name?: string;
  quantity?: number;
  product_price?: number;
  product_id?: number;
}

export interface OrderResponse {
  orders: Order[];
}

export interface CustomerDetail {
  id: number;
  name: string;
  email: string;
  phone: string;
  order_count: number;
  total_spent: number;
  last_order_date: number | null;
  products_purchased: number;
  average_order_value: number;
  status: string;
}

export interface CustomerDetailResponse {
  customers: CustomerDetail[];
}

export interface CartResponse {
  items: CartItem[];
}

export interface CheckoutResponse {
  orderId: number;
  paymentId: string;
  total: number;
}

export interface AddToCartRequest {
  productId: number;
  qty: number;
}

export interface UpdateOrderStatusRequest {
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private baseUrl = 'http://localhost:8000'; // Gateway service URL

  constructor(private http: HttpClient) { }

  // Cart operations with authentication
  addToCartWithAuth(request: AddToCartRequest, token: string): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.baseUrl}/orders/cart`, request, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      })
    });
  }

  getCartWithAuth(token: string): Observable<CartResponse> {
    return this.http.get<CartResponse>(`${this.baseUrl}/orders/cart`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  // Legacy cart operations (without auth for backward compatibility)
  addToCart(request: AddToCartRequest): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.baseUrl}/orders/cart`, request, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    });
  }

  getCart(): Observable<CartResponse> {
    return this.http.get<CartResponse>(`${this.baseUrl}/orders/cart`);
  }

  // Checkout
  checkout(): Observable<CheckoutResponse> {
    return this.http.post<CheckoutResponse>(`${this.baseUrl}/orders/checkout`, {});
  }

  // Checkout with authentication
  checkoutWithAuth(token: string): Observable<CheckoutResponse> {
    return this.http.post<CheckoutResponse>(`${this.baseUrl}/orders/checkout`, {}, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      })
    });
  }

  // Order history with authentication
  getOrderHistoryWithAuth(token: string): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`${this.baseUrl}/orders/history`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  // Legacy order history (without auth for backward compatibility)
  getOrderHistory(): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`${this.baseUrl}/orders/history`);
  }

  // Admin operations
  updateOrderStatus(orderId: number, request: UpdateOrderStatusRequest): Observable<{ id: number; status: string }> {
    return this.http.put<{ id: number; status: string }>(`${this.baseUrl}/orders/${orderId}/status`, request, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    });
  }

  // Health check
  healthCheck(): Observable<string> {
    return this.http.get(`${this.baseUrl}/health`, { responseType: 'text' });
  }

  // Admin operations
  getAllOrders(token: string): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`${this.baseUrl}/orders`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  getAllUsers(token: string): Observable<{ users: any[] }> {
    return this.http.get<{ users: any[] }>(`${this.baseUrl}/users`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  getCustomersDetailed(token: string): Observable<CustomerDetailResponse> {
    return this.http.get<CustomerDetailResponse>(`${this.baseUrl}/admin/customers/detailed`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }
}
