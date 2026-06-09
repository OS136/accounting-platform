import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RevenueSummary } from '../../interfaces';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-revenue-widget',
  standalone: true,
  imports: [CurrencyPipe],
  templateUrl: './revenue-widget.html',
  styleUrl: './revenue-widget.scss',
})
export class RevenueWidgetComponent implements OnInit {
  private dashboardService = inject(DashboardService);

  loading = signal(true);
  error = signal<string | null>(null);
  data = signal<RevenueSummary | null>(null);

  ngOnInit(): void {
    this.dashboardService.getRevenueSummary().subscribe({
      next: (res) => {
        this.data.set(res.data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[RevenueWidget] API error:', err);
        this.error.set('Kunde inte hämta intäktsöversikten.');
        this.loading.set(false);
      },
    });
  }

  readonly deltaBadgeClass = computed(() => {
    const dir = this.data()?.comparison.direction;
    if (dir === 'up')
      return 'inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 rounded-full px-2 py-0.5';
    if (dir === 'down')
      return 'inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-50 rounded-full px-2 py-0.5';
    return 'inline-flex items-center gap-1 text-xs font-medium text-gray-500 bg-gray-100 rounded-full px-2 py-0.5';
  });

  readonly deltaIconClass = computed(() => {
    const dir = this.data()?.comparison.direction;
    if (dir === 'up') return 'pi pi-arrow-up text-xs';
    if (dir === 'down') return 'pi pi-arrow-down text-xs';
    return 'pi pi-minus text-xs';
  });

  readonly deltaLabel = computed(() => {
    const d = this.data();
    if (!d || d.comparison.percent === null) return 'Ingen jämförelse';
    const sign = d.comparison.direction === 'up' ? '+' : '';
    return `${sign}${d.comparison.percent.toFixed(1)} % ${d.comparison.label}`;
  });
}
