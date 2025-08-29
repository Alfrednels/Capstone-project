import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService, Product, ProductCreate } from '../../services/product.service';

interface OrderWithDetails {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: string;
  orderDate: string;
  user_name?: string;
  user_email?: string;
  quantity?: number;
  product_price?: number;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.css']
})
export class AdminDashboardComponent implements OnInit {
  // Dashboard Stats
  totalOrders = 0;
  totalRevenue = 0;
  totalProducts = 0;
  totalCustomers = 0;

  // Theme
  currentTheme = 'light';
  adminToken: string = '';

  // Orders
  orders: OrderWithDetails[] = [];
  filteredOrders: OrderWithDetails[] = [];
  orderStatusFilter = '';
  orderSearchTerm = '';

  // Products
  products: Product[] = [];
  filteredProducts: Product[] = [];
  productSearchTerm = '';
  productCategoryFilter = '';

  // Modals
  showOrderModal = false;
  showStatusModal = false;
  showProductModal = false;
  showProductDetailsModal = false;
  showDeleteModal = false;
  
  selectedOrder: OrderWithDetails | null = null;
  selectedProduct: Product | null = null;
  productToDelete: Product | null = null;
  editingProduct: Product | null = null;
  newStatus = 'pending';

  // New Product Form
  newProduct: ProductCreate = {
    name: '',
    description: '',
    price: 0,
    stock: 0,
    category: '',
    brand: '',
    image: ''
  };

  constructor(
    private router: Router,
    private productService: ProductService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.loadTheme();
    if (isPlatformBrowser(this.platformId)) {
      this.checkAdminAuth();
      this.loadOrders();
      this.loadProducts();
      this.setupOrderListener();
    }
  }

  checkAdminAuth(): void {
    const admin = localStorage.getItem('admin');
    if (!admin) {
      this.router.navigate(['/login']);
      return;
    }
    const adminData = JSON.parse(admin);
    this.adminToken = adminData.access_token || '';
  }

  loadTheme(): void {
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem('theme') || 'light';
      this.currentTheme = savedTheme;
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }

  toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.setAttribute('data-theme', this.currentTheme);
      localStorage.setItem('theme', this.currentTheme);
    }
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('admin');
      this.router.navigate(['/login']);
    }
  }

  // Product Management Methods
  loadProducts(): void {
    if (this.adminToken) {
      this.productService.getAllProductsAdmin(this.adminToken).subscribe({
        next: (response) => {
          this.products = response.items;
          this.filteredProducts = [...this.products];
          this.totalProducts = response.total;
          this.calculateStats();
        },
        error: (error) => {
          console.error('Error loading products:', error);
          this.loadSampleProducts();
        }
      });
    } else {
      this.loadSampleProducts();
    }
  }

  loadSampleProducts(): void {
    this.products = [
      {
        id: 1,
        name: 'iPhone 15 Pro',
        description: 'Latest iPhone with advanced camera system and A17 Pro chip',
        price: 99999,
        stock: 25,
        category: 'Electronics',
        brand: 'Apple',
        image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400',
        sku: 'IPH15PRO-256',
        created_at: '2024-01-15T10:30:00.000Z',
        updated_at: '2024-01-15T10:30:00.000Z'
      },
      {
        id: 2,
        name: 'Samsung Galaxy S24',
        description: 'Premium Android smartphone with AI features',
        price: 89999,
        stock: 15,
        category: 'Electronics',
        brand: 'Samsung',
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400',
        sku: 'SAMS24-512',
        created_at: '2024-01-14T14:20:00.000Z',
        updated_at: '2024-01-14T14:20:00.000Z'
      },
      {
        id: 3,
        name: 'Nike Air Max 270',
        description: 'Comfortable running shoes with Air Max technology',
        price: 12999,
        stock: 50,
        category: 'Sports',
        brand: 'Nike',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400',
        sku: 'NIKE-AM270',
        created_at: '2024-01-13T09:15:00.000Z',
        updated_at: '2024-01-13T09:15:00.000Z'
      },
      {
        id: 4,
        name: 'MacBook Pro M3',
        description: 'Professional laptop with M3 chip for power users',
        price: 199999,
        stock: 8,
        category: 'Electronics',
        brand: 'Apple',
        image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400',
        sku: 'MBP-M3-14',
        created_at: '2024-01-12T16:45:00.000Z',
        updated_at: '2024-01-12T16:45:00.000Z'
      }
    ];
    this.filteredProducts = [...this.products];
    this.totalProducts = this.products.length;
    this.calculateStats();
  }

  filterProducts(): void {
    this.filteredProducts = this.products.filter(product => {
      const matchesCategory = !this.productCategoryFilter || product.category === this.productCategoryFilter;
      const matchesSearch = !this.productSearchTerm || 
        product.name.toLowerCase().includes(this.productSearchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(this.productSearchTerm.toLowerCase()) ||
        product.brand?.toLowerCase().includes(this.productSearchTerm.toLowerCase());
      
      return matchesCategory && matchesSearch;
    });
  }

  getStockBadgeClass(stock: number): string {
    if (stock === 0) {
      return 'badge bg-danger';
    } else if (stock <= 10) {
      return 'badge bg-warning';
    } else {
      return 'badge bg-success';
    }
  }

  onImageError(event: any): void {
    event.target.src = 'assets/placeholder-product.jpg';
  }

  // Product Modal Methods
  showAddProductModal(): void {
    this.editingProduct = null;
    this.resetNewProduct();
    this.showProductModal = true;
  }

  editProduct(product: Product): void {
    this.editingProduct = product;
    this.newProduct = {
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      category: product.category,
      brand: product.brand || '',
      image: product.image || ''
    };
    this.showProductModal = true;
  }

  closeProductModal(): void {
    this.showProductModal = false;
    this.editingProduct = null;
    this.resetNewProduct();
  }

  resetNewProduct(): void {
    this.newProduct = {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      category: '',
      brand: '',
      image: ''
    };
  }

  saveProduct(): void {
    if (this.editingProduct) {
      // Update existing product
      this.productService.updateProduct(this.editingProduct.id, this.newProduct, this.adminToken).subscribe({
        next: (updatedProduct) => {
          const index = this.products.findIndex(p => p.id === this.editingProduct!.id);
          if (index !== -1) {
            this.products[index] = { ...this.editingProduct!, ...updatedProduct };
            this.filteredProducts = [...this.products];
          }
          this.showSuccessMessage('Product updated successfully!');
          this.closeProductModal();
        },
        error: (error) => {
          console.error('Error updating product:', error);
          this.showNotification('Failed to update product', 'error');
        }
      });
    } else {
      // Create new product
      this.productService.createProduct(this.newProduct, this.adminToken).subscribe({
        next: (newProduct) => {
          this.products.unshift(newProduct);
          this.filteredProducts = [...this.products];
          this.totalProducts = this.products.length;
          this.calculateStats();
          this.showSuccessMessage('Product added successfully!');
          this.closeProductModal();
        },
        error: (error) => {
          console.error('Error creating product:', error);
          this.showNotification('Failed to create product', 'error');
        }
      });
    }
  }

  // Product Details Modal
  viewProductDetails(product: Product): void {
    this.selectedProduct = product;
    this.showProductDetailsModal = true;
  }

  closeProductDetailsModal(): void {
    this.showProductDetailsModal = false;
    this.selectedProduct = null;
  }

  // Delete Product Methods
  deleteProduct(product: Product): void {
    this.productToDelete = product;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.productToDelete = null;
  }

  confirmDeleteProduct(): void {
    if (this.productToDelete && this.adminToken) {
      this.productService.deleteProduct(this.productToDelete.id, this.adminToken).subscribe({
        next: () => {
          this.products = this.products.filter(p => p.id !== this.productToDelete!.id);
          this.filteredProducts = [...this.products];
          this.totalProducts = this.products.length;
          this.calculateStats();
          this.showSuccessMessage('Product deleted successfully!');
          this.closeDeleteModal();
        },
        error: (error) => {
          console.error('Error deleting product:', error);
          this.showNotification('Failed to delete product', 'error');
        }
      });
    }
  }

  loadOrders(): void {
    if (isPlatformBrowser(this.platformId)) {
      const adminOrdersData = localStorage.getItem('adminOrders');
      const ordersData = localStorage.getItem('orders');
      
      let localStorageOrders: any[] = [];
      
      if (adminOrdersData) {
        localStorageOrders = JSON.parse(adminOrdersData);
      } else if (ordersData) {
        localStorageOrders = JSON.parse(ordersData);
      }
      
      if (localStorageOrders.length > 0) {
        console.log('Loading orders from localStorage:', localStorageOrders);
        this.orders = localStorageOrders.map(order => ({
          ...order,
          orderNumber: order.orderNumber || `ORD-${order.id}`,
          customerName: order.user_name || order.shipping?.name || 'Unknown',
          customerEmail: order.user_email || order.shipping?.email || 'unknown@example.com',
          total: order.totalAmount || order.summary?.total || 0,
          status: order.status || 'pending',
          orderDate: order.orderDate || new Date().toISOString()
        }));
        this.filteredOrders = [...this.orders];
        this.calculateStats();
        return;
      }
    }
    
    // Sample orders if no localStorage data
    this.orders = [
      {
        id: 1,
        orderNumber: 'ORD-001',
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        total: 99998,
        status: 'pending',
        orderDate: '2024-01-15T10:30:00.000Z',
        user_name: 'John Doe',
        user_email: 'john@example.com',
        quantity: 2,
        product_price: 49999
      },
      {
        id: 2,
        orderNumber: 'ORD-002',
        customerName: 'Jane Smith',
        customerEmail: 'jane@example.com',
        total: 89999,
        status: 'processing',
        orderDate: '2024-01-14T14:20:00.000Z',
        user_name: 'Jane Smith',
        user_email: 'jane@example.com',
        quantity: 1,
        product_price: 89999
      }
    ];
    this.filteredOrders = [...this.orders];
    this.calculateStats();
  }

  calculateStats(): void {
    this.totalOrders = this.orders.length;
    this.totalRevenue = this.orders.reduce((sum, order) => sum + order.total, 0);
    this.totalProducts = this.products.length;
    this.totalCustomers = 4; // Sample data
  }

  // Order Management
  filterOrders(): void {
    this.filteredOrders = this.orders.filter(order => {
      const matchesStatus = !this.orderStatusFilter || order.status === this.orderStatusFilter;
      const matchesSearch = !this.orderSearchTerm || 
        order.customerName.toLowerCase().includes(this.orderSearchTerm.toLowerCase()) ||
        order.orderNumber.toLowerCase().includes(this.orderSearchTerm);
      
      return matchesStatus && matchesSearch;
    });
  }

  getStatusBadgeClass(status: string): string {
    if (!status || typeof status !== 'string') {
      return 'badge bg-secondary text-white';
    }
    switch (status.trim().toLowerCase()) {
      case 'pending':
        return 'badge bg-warning text-dark';
      case 'processing':
        return 'badge bg-info text-white';
      case 'shipped':
        return 'badge bg-primary text-white';
      case 'delivered':
        return 'badge bg-success text-white';
      case 'cancelled':
        return 'badge bg-danger text-white';
      case 'active':
        return 'badge bg-success text-white';
      case 'inactive':
        return 'badge bg-secondary text-white';
      default:
        return 'badge bg-secondary text-white';
    }
  }

  viewOrderDetails(order: OrderWithDetails): void {
    this.selectedOrder = order;
    this.showOrderModal = true;
  }

  closeOrderModal(): void {
    this.showOrderModal = false;
    this.selectedOrder = null;
  }

  // Status Update Methods - Key functionality for updating order status
  updateOrderStatus(order: OrderWithDetails): void {
    this.selectedOrder = order;
    this.newStatus = order.status || 'pending';
    this.showStatusModal = true;
  }

  closeStatusModal(): void {
    this.showStatusModal = false;
    this.selectedOrder = null;
    this.newStatus = 'pending';
  }

  confirmStatusUpdate(): void {
    if (this.selectedOrder && this.newStatus) {
      // Update the order status locally
      this.selectedOrder.status = this.newStatus;
      
      // Update in the orders array
      const orderIndex = this.orders.findIndex(o => o.id === this.selectedOrder!.id);
      if (orderIndex !== -1) {
        this.orders[orderIndex].status = this.newStatus;
      }
      
      // Update in the filtered orders array
      const filteredIndex = this.filteredOrders.findIndex(o => o.id === this.selectedOrder!.id);
      if (filteredIndex !== -1) {
        this.filteredOrders[filteredIndex].status = this.newStatus;
      }
      
      // Update in localStorage
      if (isPlatformBrowser(this.platformId)) {
        const adminOrdersData = localStorage.getItem('adminOrders');
        if (adminOrdersData) {
          const adminOrders = JSON.parse(adminOrdersData);
          const orderToUpdate = adminOrders.find((o: any) => o.id === this.selectedOrder!.id);
          if (orderToUpdate) {
            orderToUpdate.status = this.newStatus;
            localStorage.setItem('adminOrders', JSON.stringify(adminOrders));
          }
        }
        
        const ordersData = localStorage.getItem('orders');
        if (ordersData) {
          const orders = JSON.parse(ordersData);
          const orderToUpdate = orders.find((o: any) => o.id === this.selectedOrder!.id);
          if (orderToUpdate) {
            orderToUpdate.status = this.newStatus;
            localStorage.setItem('orders', JSON.stringify(orders));
          }
        }
      }
      
      this.showSuccessMessage(`Order status updated to ${this.newStatus}!`);
      this.closeStatusModal();
    }
  }

  // Setup listener for new orders
  setupOrderListener(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('orderPlaced', (event: any) => {
        console.log('Order placed event received:', event.detail);
        this.loadOrders();
        this.showNotification('New order received!', 'info');
      });
      
      setInterval(() => {
        this.checkForNewOrders();
      }, 10000);
    }
  }

  // Check for new orders by comparing localStorage
  checkForNewOrders(): void {
    if (isPlatformBrowser(this.platformId)) {
      const adminOrdersData = localStorage.getItem('adminOrders');
      const ordersData = localStorage.getItem('orders');
      
      let currentOrders: any[] = [];
      if (adminOrdersData) {
        currentOrders = JSON.parse(adminOrdersData);
      } else if (ordersData) {
        currentOrders = JSON.parse(ordersData);
      }
      
      if (currentOrders.length > this.orders.length) {
        console.log(`Found ${currentOrders.length - this.orders.length} new orders, refreshing dashboard`);
        this.loadOrders();
        this.showNotification('New orders detected!', 'info');
      }
    }
  }

  // Refresh orders
  refreshOrders(): void {
    this.loadOrders();
    this.loadProducts();
    this.showNotification(`Loaded ${this.orders.length} orders and ${this.products.length} products`, 'success');
  }

  // Get count of currently logged-in users
  getLoggedInUsersCount(): number {
    let count = 0;
    
    const user = localStorage.getItem('user');
    if (user) {
      count++;
    }
    
    const admin = localStorage.getItem('admin');
    if (admin) {
      count++;
    }
    
    return count;
  }

  // Utility Methods
  showSuccessMessage(message: string): void {
    if (isPlatformBrowser(this.platformId)) {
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
      
      setTimeout(() => {
        notification.remove();
      }, 3000);
    }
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
      }, 5000);
    }
  }
}
