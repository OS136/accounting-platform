import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators, FormsModule } from '@angular/forms';
import { FloatLabelModule } from 'primeng/floatlabel';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { CurrencyPipe } from '@angular/common';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { finalize } from 'rxjs';
import {
  CreateExpenseRequest,
  ExpenseApiItem,
  ExpenseService,
} from '../../services/expense.service';
import { InvoiceService, ProductCategoryApiItem } from '../../services/invoice.service';
import { CountisModalComponent } from '../../components/countis-modal/countis-modal';

export interface ExpenseTableRow {
  expenseName: string;
  expenseNumber: string;
  expenseDate: string;
  type: string;
  supplierName: string;
  price: number;
  attachmentPath: string | null;
}

export interface ExpenseFilterValues {
  expenseName: string;
  expenseNumber: string;
  supplierName: string;
  fromDate: Date | null;
  toDate: Date | null;
  productCategoryId: number | null;
}

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    FloatLabelModule,
    InputNumberModule,
    SelectModule,
    DatePickerModule,
    InputTextModule,
    ButtonModule,
    CurrencyPipe,
    TableModule,
    TagModule,
    CountisModalComponent,
  ],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss',
})
export class ExpensesComponent {
  private expenseService = inject(ExpenseService);
  private invoiceService = inject(InvoiceService);
  private formBuilder = inject(NonNullableFormBuilder);

  isLoading = signal(false);
  isCreateExpenseModalVisible = signal(false);
  errorMessage = '';

  expenses: ExpenseTableRow[] = [];
  productCategoryOptions = signal<ProductCategoryApiItem[]>([]);

  private readonly defaultProductCategory: ProductCategoryApiItem = {
    id: null as unknown as number,
    name: 'Ingen kategori',
  };

  private lastFilterValues: ExpenseFilterValues = {
    expenseName: '',
    expenseNumber: '',
    supplierName: '',
    fromDate: null,
    toDate: null,
    productCategoryId: null,
  };

  filterValues: ExpenseFilterValues = { ...this.lastFilterValues };

  vatOptions = [
    { label: '0%', value: 0 },
    { label: '6%', value: 6 },
    { label: '12%', value: 12 },
    { label: '25%', value: 25 },
  ];

  ngOnInit(): void {
    this.invoiceService.getInvoiceCategories().subscribe({
      next: (response) => {
        this.productCategoryOptions.set([this.defaultProductCategory, ...response.data]);
      },
      error: (error) => {
        console.error('Failed to fetch expense categories:', error);
        this.productCategoryOptions.set([this.defaultProductCategory]);
      },
    });
  }

  openCreateExpenseModal(): void {
    this.isCreateExpenseModalVisible.set(true);
  }

  closeCreateExpenseModal(): void {
    this.isCreateExpenseModalVisible.set(false);
  }

  onCancelCreateExpense(): void {
    this.resetCreateExpenseFormInteractionState();
    this.closeCreateExpenseModal();
  }

  private resetCreateExpenseFormInteractionState(): void {
    this.createExpenseForm.markAsUntouched();
    this.createExpenseForm.markAsPristine();
    this.createExpenseForm.updateValueAndValidity({ emitEvent: false });
  }

  onSaveCreateExpense(): void {
    if (this.createExpenseForm.invalid) {
      this.touchCreateExpenseForm();
      return;
    }

    const rawFormValue = this.createExpenseForm.getRawValue();
    const expenseDate = this.toApiDateString(rawFormValue.expense.expenseDate);

    if (!expenseDate || rawFormValue.expense.category === null) {
      this.errorMessage = 'Kostnadsdatum eller kategori är ogiltigt.';
      this.touchCreateExpenseForm();
      return;
    }

    const file = this.selectedAttachmentFiles[0] ?? null;

    if (file) {
      this.expenseService.uploadAttachment(file).subscribe({
        next: (response) => this.submitExpense(response.data.path),
        error: () => {
          this.errorMessage = 'Kunde inte ladda upp filen. Försök igen.';
        },
      });
    } else {
      this.submitExpense(null);
    }
  }

  private submitExpense(attachmentPath: string | null): void {
    const rawFormValue = this.createExpenseForm.getRawValue();
    const expenseDate = this.toApiDateString(rawFormValue.expense.expenseDate)!;

    const payload: CreateExpenseRequest = {
      productCategoryId: rawFormValue.expense.category!,
      expenseName: rawFormValue.expense.expenseName,
      expenseNumber: rawFormValue.expense.expenseNumber,
      supplierName: rawFormValue.expense.supplierName,
      price: rawFormValue.expense.price,
      incomingVat: rawFormValue.expense.incomingVat,
      expenseDate,
      attachmentPath,
    };

    this.expenseService.createExpense(payload).subscribe({
      next: () => {
        this.errorMessage = '';
        this.resetCreateExpenseForm();
        this.closeCreateExpenseModal();
        this.onFilterClick(this.lastFilterValues);
      },
      error: (error) => {
        console.error('Failed to create expense:', error);
        this.errorMessage = error.error?.message || 'Kunde inte skapa kostnaden. Försök igen.';
      },
    });
  }

  private toApiDateString(value: unknown): string | null {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value.toISOString().split('T')[0];
    }

    if (typeof value === 'string' && value.trim().length > 0) {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString().split('T')[0];
      }
    }

    return null;
  }

  private resetCreateExpenseForm(): void {
    this.createExpenseForm.reset({
      expense: {
        expenseName: '',
        expenseNumber: '',
        supplierName: '',
        category: null,
        price: 0,
        incomingVat: 25,
        expenseDate: '',
      },
      attachments: {
        files: [],
      },
    });
    this.createExpenseForm.markAsPristine();
    this.createExpenseForm.markAsUntouched();
  }

  onFilterClick(filterValues: ExpenseFilterValues): void {
    if (this.isLoading()) {
      return;
    }

    this.lastFilterValues = filterValues;
    this.errorMessage = '';
    this.isLoading.set(true);

    const filterParams = {
      fromDate: filterValues.fromDate
        ? filterValues.fromDate.toISOString().split('T')[0]
        : undefined,
      toDate: filterValues.toDate ? filterValues.toDate.toISOString().split('T')[0] : undefined,
      productCategoryId: filterValues.productCategoryId ?? undefined,
      supplierName: filterValues.supplierName.trim() || undefined,
      expenseName: filterValues.expenseName.trim() || undefined,
      expenseNumber: filterValues.expenseNumber.trim() || undefined,
    };

    this.expenseService
      .getExpenses(filterParams)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => {
          this.expenses = response.data.map((expense) => this.toTableRow(expense));
        },
        error: (error) => {
          console.error('Failed to fetch expenses:', error);
          this.errorMessage = error.error?.message || 'Kunde inte hämta kostnader. Försök igen.';
          this.expenses = [];
        },
      });
  }

  onFilterReset(): void {
    this.filterValues = {
      expenseName: '',
      expenseNumber: '',
      supplierName: '',
      fromDate: null,
      toDate: null,
      productCategoryId: null,
    };
    this.expenses = [];
  }

  onAttachmentInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const newFiles = input.files ? Array.from(input.files) : [];
    const existingFiles: File[] = this.attachmentsGroup.get('files')?.value || [];
    const merged = [...existingFiles, ...newFiles];
    this.attachmentsGroup.get('files')?.setValue(merged);
    input.value = '';
  }

  removeAttachment(index: number): void {
    const currentFiles = this.attachmentsGroup.get('files')?.value || [];
    const updatedFiles = currentFiles.filter((_: File, i: number) => i !== index);
    this.attachmentsGroup.get('files')?.setValue(updatedFiles);
  }

  get selectedAttachmentFiles(): File[] {
    return this.attachmentsGroup.get('files')?.value || [];
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) {
      return '0 B';
    }
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const size = bytes / Math.pow(1024, exponent);
    return `${size.toFixed(2)} ${units[exponent]}`;
  }

  private toTableRow(expense: ExpenseApiItem): ExpenseTableRow {
    return {
      expenseName: expense.expenseName,
      expenseNumber: expense.expenseNumber,
      expenseDate: expense.expenseDate,
      type: expense.productCategoryName,
      supplierName: expense.supplierName,
      price: expense.price,
      attachmentPath: expense.attachmentPath,
    };
  }

  get totalPrice(): number {
    return this.expenses.reduce((sum, e) => sum + e.price, 0);
  }

  createExpenseForm = this.formBuilder.group({
    expense: this.formBuilder.group({
      expenseName: ['', [Validators.required, Validators.minLength(2)]],
      expenseNumber: ['', [Validators.required, Validators.minLength(1)]],
      supplierName: ['', [Validators.required, Validators.minLength(2)]],
      category: [null as number | null, Validators.required],
      price: [0, [Validators.required, Validators.min(1)]],
      incomingVat: [25, Validators.required],
      expenseDate: ['', Validators.required],
    }),
    attachments: this.formBuilder.group({
      files: [[] as File[]],
    }),
  });

  get expenseGroup() {
    return this.createExpenseForm.controls.expense;
  }

  get attachmentsGroup() {
    return this.createExpenseForm.controls.attachments;
  }

  get isCreateExpenseSaveDisabled(): boolean {
    return this.isLoading() || this.createExpenseForm.invalid;
  }

  hasCreateExpenseError(path: string, errorCode: string): boolean {
    const control = this.createExpenseForm.get(path);
    return !!control && control.hasError(errorCode) && (control.touched || control.dirty);
  }

  touchCreateExpenseForm(): void {
    this.createExpenseForm.markAllAsTouched();
  }

  getCategoryTag(
    type: string,
  ): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    const normalized = type.trim().toLowerCase();
    const map: Record<
      string,
      'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast'
    > = {
      produkt: 'success',
      tjänst: 'info',
      abonnemang: 'warn',
      service: 'info',
      general: 'success',
      home: 'warn',
      office: 'danger',
      other: 'contrast',
    };
    return map[normalized] ?? 'secondary';
  }
}
