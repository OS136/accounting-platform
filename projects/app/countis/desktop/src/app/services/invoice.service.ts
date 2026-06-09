import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { filter, from, Observable } from 'rxjs';

export interface InvoiceApiItem {
  id: number;
  userId: number;
  productCategoryId: number;
  productCategoryName: string;
  invoiceNumber: string;
  invoiceName: string;
  price: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  orgNumber: string;
  outgoingVat: number;
  createdDate: string;
  endingDate: string;
  attachmentPath: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface ProductCategoryApiItem {
  id: number;
  name: string;
}

export interface InvoicesResponse {
  success: boolean;
  message: string;
  data: InvoiceApiItem[];
}

export interface InvoiceCategoriesResponse {
  success: boolean;
  message: string;
  data: ProductCategoryApiItem[];
}

export interface CreateInvoiceRequest {
  productCategoryId: number;
  invoiceNumber: string;
  invoiceName: string;
  price: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  orgNumber: string;
  outgoingVat: number;
  createdDate: string;
  endingDate: string;
  attachmentPath?: string | null;
}

export interface CreateInvoiceResponse {
  success: boolean;
  message: string;
  data: InvoiceApiItem;
}
export interface InvoiceFilterParams {
  fromDate?: string;
  toDate?: string;
  productCategoryId?: number;
  invoiceName?: string;
  invoiceNumber?: string;
  clientName?: string;
}

@Injectable({
  providedIn: 'root',
})
export class InvoiceService {
  private http = inject(HttpClient);
  private API_URL = 'http://localhost:3000';

  getInvoices(filters: InvoiceFilterParams = {}): Observable<InvoicesResponse> {
    let params = new HttpParams();
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);
    if (filters.productCategoryId)
      params = params.set('productCategoryId', filters.productCategoryId.toString());
    if (filters.clientName) params = params.set('clientName', filters.clientName);
    if (filters.invoiceName) params = params.set('invoiceName', filters.invoiceName);
    if (filters.invoiceNumber) params = params.set('invoiceNumber', filters.invoiceNumber);
    return this.http.get<InvoicesResponse>(`${this.API_URL}/invoices`, { params });
  }

  uploadAttachment(file: File): Observable<{ success: boolean; data: { path: string } }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ success: boolean; data: { path: string } }>(
      `${this.API_URL}/invoices/upload`,
      form,
    );
  }
  getInvoiceCategories(): Observable<InvoiceCategoriesResponse> {
    return this.http.get<InvoiceCategoriesResponse>(`${this.API_URL}/invoices/categories`);
  }

  createInvoice(payload: CreateInvoiceRequest): Observable<CreateInvoiceResponse> {
    return this.http.post<CreateInvoiceResponse>(`${this.API_URL}/invoices`, payload);
  }
}
