import { Component, signal } from '@angular/core';
import { WidgetsWrapper } from '../../components/wigets-wrapper/widgets-wrapper';
import { Widget } from '../../components/widget/widget';
import { RevenueWidgetComponent } from '../../components/revenue-widget/revenue-widget';
import { WidgetInterface } from '../../interfaces';
import { ExpensesWidgetComponent } from '../../components/expenses-widget/expenses-widget';
import { BalanceWidgetComponent } from '../../components/balance-widget/balance-widget';

@Component({
  selector: 'app-dashboard',
  imports: [
    WidgetsWrapper,
    Widget,
    RevenueWidgetComponent,
    ExpensesWidgetComponent,
    BalanceWidgetComponent,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly widgets = signal<WidgetInterface[]>([]);

  ngOnInit() {
    // we faked api call and set the widgets here, but in real life we would fetch this data from an api and set it here
    this.widgets.set([
      {
        title: 'Fakturor',
        description: 'Description for Widget 1',
        icon: 'pi pi-file-edit',
      },

      {
        title: 'Ingående moms',
        description: 'Description for Widget 3',
        icon: 'pi pi-arrow-down',
      },
      {
        title: 'Utgående moms',
        description: 'Description for Widget 4',
        icon: 'pi pi-arrow-up',
      },
      {
        title: 'Årets resultat',
        description: 'Description for Widget 5',
        icon: 'pi pi-chart-line',
      },
      {
        title: 'Intakter innevarande år',
        description: 'Description for Widget 6',
        icon: 'pi pi-plus-circle',
      },
      {
        title: 'Kostnader innevarande år',
        description: 'Description for Widget 7',
        icon: 'pi pi-minus-circle',
      },
    ]);
  }
}
