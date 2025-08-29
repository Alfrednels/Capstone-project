import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  brand?: string;
  image?: string;
  sku?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProductCreate {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  brand?: string;
  image?: string;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
}

export interface ProductAdminResponse {
  items: Product[];
  total: number;
  low_stock: number;
  out_of_stock: number;
}

export interface ProductSearchResponse {
  items: Product[];
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private baseUrl = 'http://localhost:8000'; // Gateway service URL

  constructor(private http: HttpClient) { }

  getProducts(page: number = 1, limit: number = 20): Observable<ProductListResponse> {
    return this.http.get<ProductListResponse>(`${this.baseUrl}/products?page=${page}&limit=${limit}`);
  }

  getAllProductsAdmin(token: string): Observable<ProductAdminResponse> {
    return this.http.get<ProductAdminResponse>(`${this.baseUrl}/products/admin/all`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  getAllProducts(token: string): Observable<ProductAdminResponse> {
    return this.http.get<ProductAdminResponse>(`${this.baseUrl}/products`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/products/${id}`);
  }

  searchProducts(query: string): Observable<ProductSearchResponse> {
    return this.http.get<ProductSearchResponse>(`${this.baseUrl}/products/search?q=${encodeURIComponent(query)}`);
  }

  createProduct(product: ProductCreate, token: string): Observable<Product> {
    console.log('Creating product with data:', product);
    console.log('Using endpoint:', `${this.baseUrl}/admin/products/`);
    return this.http.post<Product>(`${this.baseUrl}/admin/products/`, product, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      })
    });
  }

  updateProduct(id: number, product: ProductCreate, token: string): Observable<Product> {
    console.log('Updating product with ID:', id);
    console.log('Update data:', product);
    console.log('Using endpoint:', `${this.baseUrl}/products/${id}`);
    return this.http.patch<Product>(`${this.baseUrl}/products/${id}`, product, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      })
    });
  }

  deleteProduct(id: number, token: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/products/${id}`, {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`
      })
    });
  }

  validateInventory(items: { productId: number; qty: number }[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/products/inventory/validate`, { items }, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'X-Internal-Key': 'internal-key'
      })
    });
  }

  decrementInventory(items: { productId: number; qty: number }[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/products/inventory/decrement`, { items }, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'X-Internal-Key': 'internal-key'
      })
    });
  }
}
