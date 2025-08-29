import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: Date;
  status: string;
  productsPurchased: number;
  averageOrderValue: number;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private customersSubject = new BehaviorSubject<Customer[]>([]);
  public customers$ = this.customersSubject.asObservable();

  constructor() {
    this.loadCustomersFromStorage();
  }

  private loadCustomersFromStorage(): void {
    const storedCustomers = localStorage.getItem('adminCustomers');
    if (storedCustomers) {
      const customers = JSON.parse(storedCustomers);
      this.customersSubject.next(customers);
    }
  }

  addNewCustomer(customerData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    id?: number;
  }): void {
    const newCustomer: Customer = {
      id: customerData.id || Date.now(),
      firstName: customerData.firstName,
      lastName: customerData.lastName,
      email: customerData.email,
      phone: customerData.phone,
      orderCount: 0,
      totalSpent: 0,
      lastOrderDate: new Date(),
      status: 'Active',
      productsPurchased: 0,
      averageOrderValue: 0
    };

    const currentCustomers = this.customersSubject.value;
    const updatedCustomers = [...currentCustomers, newCustomer];
    
    this.customersSubject.next(updatedCustomers);
    localStorage.setItem('adminCustomers', JSON.stringify(updatedCustomers));
  }

  getCustomers(): Customer[] {
    return this.customersSubject.value;
  }

  getTotalCustomers(): number {
    return this.customersSubject.value.length;
  }

  updateCustomerStats(customerId: number, orderData: any): void {
    const currentCustomers = this.customersSubject.value;
    const customerIndex = currentCustomers.findIndex(c => c.id === customerId);
    
    if (customerIndex !== -1) {
      const customer = currentCustomers[customerIndex];
      customer.orderCount += 1;
      customer.totalSpent += orderData.total || 0;
      customer.lastOrderDate = new Date();
      customer.productsPurchased += orderData.quantity || 1;
      customer.averageOrderValue = customer.totalSpent / customer.orderCount;
      
      const updatedCustomers = [...currentCustomers];
      this.customersSubject.next(updatedCustomers);
      localStorage.setItem('adminCustomers', JSON.stringify(updatedCustomers));
    }
  }

  refreshCustomers(): void {
    this.loadCustomersFromStorage();
  }
}
