import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  FinancialAccount,
  FinancialMovementType,
  accountTypeLabel,
  displayDate,
} from 'src/app/shared/models';
import { ApiService } from 'src/app/shared/services/ApiService';

const ICONS: Record<string, string> = {
  banco: 'fas fa-university',
  billetera: 'fas fa-wallet',
  efectivo: 'fas fa-money-bill-wave',
  inversion: 'fas fa-chart-line',
  otro: 'fas fa-piggy-bank',
};

/** Cuentas con su saldo actual */
@Component({
  standalone: false,
  selector: 'app-accounts',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './accounts.component.html',
})
export class AccountsComponent implements OnInit {
  accounts: FinancialAccount[] = [];
  showInactive = false;

  showAccountForm = false;
  editedAccount: FinancialAccount | null = null;

  showMovementForm = false;
  movementType: FinancialMovementType = 'egreso';
  movementAccount: number | null = null;

  readonly typeLabel = accountTypeLabel;
  readonly displayDate = displayDate;

  constructor(
    readonly titleService: Title,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly router: Router,
  ) {
    this.titleService.setTitle('Finanzas - Cuentas');
  }

  ngOnInit(): void {
    this.load();
  }

  get visibleAccounts(): FinancialAccount[] {
    return this.accounts.filter((a) => this.showInactive || a.activa);
  }

  /** Suma de los saldos de las cuentas activas */
  get totalBalance(): number {
    return this.accounts
      .filter((a) => a.activa)
      .reduce((total, a) => total + (a.balance ?? 0), 0);
  }

  get hasInactive(): boolean {
    return this.accounts.some((a) => !a.activa);
  }

  icon(type: string): string {
    return ICONS[type] ?? ICONS['otro'];
  }

  load(): void {
    this.spinner.show();
    this.api
      .get<ApiResponse<FinancialAccount[]>>(ApiRequest.financeAccounts)
      .subscribe({
        next: (resp) => {
          this.accounts = resp.data;
          this.spinner.hide();
        },
        error: () => this.spinner.hide(),
      });
  }

  newAccount(): void {
    this.editedAccount = null;
    this.showAccountForm = true;
  }

  editAccount(account: FinancialAccount): void {
    this.editedAccount = account;
    this.showAccountForm = true;
  }

  onAccountFormClosed(saved: boolean): void {
    this.showAccountForm = false;
    if (saved) this.load();
  }

  newMovement(type: FinancialMovementType, accountId: number | null = null): void {
    this.movementType = type;
    this.movementAccount = accountId;
    this.showMovementForm = true;
  }

  onMovementFormClosed(saved: boolean): void {
    this.showMovementForm = false;
    if (saved) this.load();
  }

  viewMovements(account: FinancialAccount): void {
    this.router.navigate(['/finanzas/movimientos'], {
      queryParams: { cuenta: account.id },
    });
  }
}
