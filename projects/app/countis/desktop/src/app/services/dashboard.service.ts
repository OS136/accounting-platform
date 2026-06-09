import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RevenueSummary, ExpenseSummary, BalanceSummary } from '../interfaces';

export interface RevenueSummaryResponse {
  success: boolean;
  message: string;
  data: RevenueSummary;
}

export interface ExpenseSummaryResponse {
  success: boolean;
  message: string;
  data: ExpenseSummary;
}

export interface BalanceSummaryResponse {
  success: boolean;
  message: string;
  data: BalanceSummary;
}
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:3000';

  getRevenueSummary(): Observable<RevenueSummaryResponse> {
    return this.http.get<RevenueSummaryResponse>(`${this.API_URL}/dashboard/revenue-summary`);
  }

  getExpenseSummary(): Observable<ExpenseSummaryResponse> {
    return this.http.get<ExpenseSummaryResponse>(`${this.API_URL}/dashboard/expense-summary`);
  }

  getBalanceSummary(): Observable<BalanceSummaryResponse> {
    return this.http.get<BalanceSummaryResponse>(`${this.API_URL}/dashboard/balance-summary`);
  }
}
