import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { BalanceSummary } from '../../interfaces';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-balance-widget',
  standalone: true,
  imports: [CurrencyPipe],
  templateUrl: './balance-widget.html',
  styleUrl: './balance-widget.scss',
})
export class BalanceWidgetComponent implements OnInit {
  private dashboardService = inject(DashboardService);

  loading = signal(true);
  error = signal<string | null>(null);
  data = signal<BalanceSummary | null>(null);

  ngOnInit(): void {
    this.dashboardService.getBalanceSummary().subscribe({
      next: (res) => { this.data.set(res.data); this.loading.set(false); },
      error: (err) => {
        console.error('[BalanceWidget] API error:', err);
        this.error.set('Kunde inte hämta balansöversikten.');
        this.loading.set(false);
      },
    });
  }

  readonly balanceClass = computed(() => {
    const b = this.data()?.balance ?? 0;
    return b >= 0 ? 'text-3xl font-bold text-green-400' : 'text-3xl font-bold text-red-400';
  });
}
