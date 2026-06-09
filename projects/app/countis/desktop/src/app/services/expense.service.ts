import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ExpenseApiItem {
  id: number;
  userId: number;
  productCategoryId: number;
  productCategoryName: string;
  expenseName: string;
  expenseNumber: string;
  supplierName: string;
  price: number;
  incomingVat: number;
  expenseDate: string;
  attachmentPath: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface ExpensesResponse {
  success: boolean;
  message: string;
  data: ExpenseApiItem[];
}

export interface CreateExpenseRequest {
  productCategoryId: number;
  expenseName: string;
  expenseNumber: string;
  supplierName: string;
  price: number;
  incomingVat: number;
  expenseDate: string;
  attachmentPath?: string | null;
}

export interface CreateExpenseResponse {
  success: boolean;
  message: string;
  data: ExpenseApiItem;
}

export interface ExpenseFilterParams {
  fromDate?: string;
  toDate?: string;
  productCategoryId?: number;
  expenseName?: string;
  expenseNumber?: string;
  supplierName?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ExpenseService {
  private http = inject(HttpClient);
  private API_URL = 'http://localhost:3000';

  getExpenses(filters: ExpenseFilterParams = {}): Observable<ExpensesResponse> {
    let params = new HttpParams();
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);
    if (filters.productCategoryId)
      params = params.set('productCategoryId', filters.productCategoryId.toString());
    if (filters.supplierName) params = params.set('supplierName', filters.supplierName);
    if (filters.expenseName) params = params.set('expenseName', filters.expenseName);
    if (filters.expenseNumber) params = params.set('expenseNumber', filters.expenseNumber);
    return this.http.get<ExpensesResponse>(`${this.API_URL}/expenses`, { params });
  }

  uploadAttachment(file: File): Observable<{ success: boolean; data: { path: string } }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ success: boolean; data: { path: string } }>(
      `${this.API_URL}/expenses/upload`,
      form,
    );
  }

  createExpense(payload: CreateExpenseRequest): Observable<CreateExpenseResponse> {
    return this.http.post<CreateExpenseResponse>(`${this.API_URL}/expenses`, payload);
  }
}
