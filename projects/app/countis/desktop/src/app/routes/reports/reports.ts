import { Component, inject, signal, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { TableModule } from 'primeng/table';
import { DashboardService } from '../../services/dashboard.service';
import {
  RevenueSummary,
  ExpenseSummary,
  BalanceSummary,
  RevenueTrendPoint,
} from '../../interfaces';

export interface MonthRow {
  monthLabel: string;
  revenue: number;
  expense: number;
  result: number;
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe, TableModule],
  templateUrl: './reports.html',
})
export class ReportsComponent implements OnInit {
  private dashboardService = inject(DashboardService);

  isLoading = signal(true);
  errorMessage = signal('');

  revenueSummary = signal<RevenueSummary | null>(null);
  expenseSummary = signal<ExpenseSummary | null>(null);
  balanceSummary = signal<BalanceSummary | null>(null);
  monthRows = signal<MonthRow[]>([]);

  ngOnInit(): void {
    forkJoin({
      revenue: this.dashboardService.getRevenueSummary(),
      expense: this.dashboardService.getExpenseSummary(),
      balance: this.dashboardService.getBalanceSummary(),
    }).subscribe({
      next: ({ revenue, expense, balance }) => {
        this.revenueSummary.set(revenue.data);
        this.expenseSummary.set(expense.data);
        this.balanceSummary.set(balance.data);
        this.monthRows.set(this.buildMonthRows(revenue.data.trend, expense.data.trend));
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Kunde inte ladda rapportdata. Försök igen senare.');
        this.isLoading.set(false);
      },
    });
  }

  private buildMonthRows(
    revenueTrend: RevenueTrendPoint[],
    expenseTrend: RevenueTrendPoint[],
  ): MonthRow[] {
    const expenseMap = new Map(expenseTrend.map((e) => [e.monthKey, e.amount]));
    return revenueTrend.map((r) => ({
      monthLabel: r.monthLabel,
      revenue: r.amount,
      expense: expenseMap.get(r.monthKey) ?? 0,
      result: r.amount - (expenseMap.get(r.monthKey) ?? 0),
    }));
  }

  get balanceClass(): string {
    const b = this.balanceSummary();
    if (!b) return '';
    return b.balance >= 0 ? 'text-green-600' : 'text-red-600';
  }

  get totalRevenue(): number {
    return this.monthRows().reduce((sum, r) => sum + r.revenue, 0);
  }

  get totalExpense(): number {
    return this.monthRows().reduce((sum, r) => sum + r.expense, 0);
  }
}
