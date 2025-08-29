import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../services/product.service';
import { AuthService } from '../../services/auth.service';

interface Product {
  id?: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image: string;
  brand?: string;
  created_at?: string;
  updated_at?: string;
}

interface CreateProductRequest {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image: string;
  brand?: string;
}

interface UpdateProductRequest {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  category?: string;
  image?: string;
  brand?: string;
}

@Component({
  selector: 'app-admin-product',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product.html',
  styleUrls: ['./product.css']
})
export class AdminProductComponent implements OnInit {
  products: Product[] = [];
  newProduct: CreateProductRequest = {
    name: '',
    description: '',
    price: 0,
    stock: 0,
    category: '',
    image: '',
    brand: ''
  };
  
  editingProduct: Product | null = null;
  isEditing = false;
  isLoading = false;
  showAddForm = false;
  searchTerm = '';
  selectedCategory = '';
  
  categories = [
    'Electronics',
    'Clothing',
    'Books',
    'Home & Garden',
    'Sports',
    'Beauty',
    'Toys',
    'Automotive',
    'Health',
    'Food & Beverages'
  ];

  constructor(
    private productService: ProductService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading = true;
    const token = this.authService.getToken();
    
    if (token) {
      this.productService.getAllProductsAdmin(token).subscribe({
        next: (response) => {
          this.products = (response.items || []).map(product => ({
            ...product,
            image: product.image || this.getDefaultImage(product.category)
          }));
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading products:', error);
          this.showNotification('Failed to load products', 'error');
          this.isLoading = false;
        }
      });
    } else {
      this.showNotification('Authentication required', 'error');
      this.isLoading = false;
    }
  }

  addProduct(): void {
    if (!this.validateProduct(this.newProduct)) {
      return;
    }

    this.isLoading = true;
    const token = this.authService.getToken();
    
    if (token) {
      this.productService.createProduct(this.newProduct, token).subscribe({
        next: (response) => {
          this.showNotification('Product created successfully!', 'success');
          this.resetForm();
          this.loadProducts();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error creating product:', error);
          this.showNotification('Failed to create product', 'error');
          this.isLoading = false;
        }
      });
    } else {
      this.showNotification('Authentication required', 'error');
      this.isLoading = false;
    }
  }

  updateProduct(): void {
    if (!this.editingProduct || !this.editingProduct.id) {
      return;
    }

    if (!this.validateProduct(this.editingProduct)) {
      return;
    }

    this.isLoading = true;
    const token = this.authService.getToken();
    
    if (token) {
      const updateData: CreateProductRequest = {
        name: this.editingProduct.name,
        description: this.editingProduct.description,
        price: this.editingProduct.price,
        stock: this.editingProduct.stock,
        category: this.editingProduct.category,
        image: this.editingProduct.image,
        brand: this.editingProduct.brand
      };

      this.productService.updateProduct(this.editingProduct.id, updateData, token).subscribe({
        next: (response) => {
          this.showNotification('Product updated successfully!', 'success');
          this.cancelEdit();
          this.loadProducts();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error updating product:', error);
          this.showNotification('Failed to update product', 'error');
          this.isLoading = false;
        }
      });
    } else {
      this.showNotification('Authentication required', 'error');
      this.isLoading = false;
    }
  }

  deleteProduct(productId: number): void {
    if (confirm('Are you sure you want to delete this product?')) {
      this.isLoading = true;
      const token = this.authService.getToken();
      
      if (token) {
        this.productService.deleteProduct(productId, token).subscribe({
          next: () => {
            this.showNotification('Product deleted successfully!', 'success');
            this.loadProducts();
            this.isLoading = false;
          },
          error: (error) => {
            console.error('Error deleting product:', error);
            this.showNotification('Failed to delete product', 'error');
            this.isLoading = false;
          }
        });
      } else {
        this.showNotification('Authentication required', 'error');
        this.isLoading = false;
      }
    }
  }

  editProduct(product: Product): void {
    this.editingProduct = { ...product };
    this.isEditing = true;
    this.showAddForm = false;
  }

  cancelEdit(): void {
    this.editingProduct = null;
    this.isEditing = false;
  }

  resetForm(): void {
    this.newProduct = {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      category: '',
      image: '',
      brand: ''
    };
    this.showAddForm = false;
  }

  validateProduct(product: Product): boolean {
    if (!product.name.trim()) {
      this.showNotification('Product name is required', 'error');
      return false;
    }
    
    if (!product.description.trim()) {
      this.showNotification('Product description is required', 'error');
      return false;
    }
    
    if (product.price <= 0) {
      this.showNotification('Price must be greater than 0', 'error');
      return false;
    }
    
    if (product.stock < 0) {
      this.showNotification('Stock cannot be negative', 'error');
      return false;
    }
    
    if (!product.category.trim()) {
      this.showNotification('Category is required', 'error');
      return false;
    }
    
    if (!product.image.trim()) {
      this.showNotification('Product image URL is required', 'error');
      return false;
    }
    
    return true;
  }

  get filteredProducts(): Product[] {
    let filtered = this.products;
    
    if (this.searchTerm) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        product.category.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }
    
    if (this.selectedCategory) {
      filtered = filtered.filter(product => product.category === this.selectedCategory);
    }
    
    return filtered;
  }

  formatPrice(price: number): string {
    return price.toLocaleString('en-IN');
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getDefaultImage(category: string): string {
    const images = {
      'Electronics': 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&h=300&fit=crop',
      'Clothing': 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=300&fit=crop',
      'Books': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=300&h=300&fit=crop',
      'Home & Garden': 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&h=300&fit=crop',
      'Sports': 'https://images.unsplash.com/photo-1553778263-73a83bab9b0c?w=300&h=300&fit=crop',
      'Beauty': 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=300&h=300&fit=crop',
      'Toys': 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&h=300&fit=crop',
      'Automotive': 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=300&h=300&fit=crop',
      'Health': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=300&h=300&fit=crop',
      'Food & Beverages': 'https://images.unsplash.com/photo-1504674900244-3b3b3b3b3b3b?w=300&h=300&fit=crop'
    };
    return images[category as keyof typeof images] || 'https://via.placeholder.com/300x200?text=Product';
  }

  getStockStatus(stock: number): string {
    if (stock === 0) return 'Out of Stock';
    if (stock < 10) return 'Low Stock';
    if (stock < 50) return 'Medium Stock';
    return 'In Stock';
  }

  getTotalProducts(): number {
    return this.filteredProducts.length;
  }

  getLowStockCount(): number {
    return this.filteredProducts.filter(p => p.stock > 0 && p.stock < 10).length;
  }

  getOutOfStockCount(): number {
    return this.filteredProducts.filter(p => p.stock === 0).length;
  }

  getInStockCount(): number {
    return this.filteredProducts.filter(p => p.stock >= 10).length;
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
      }, 4000);
    }
  }
}
