import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { forkJoin } from 'rxjs';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  FinancialAccount,
  PaymentMethodAccount,
  mensajeDeError,
} from 'src/app/shared/models';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';

/** Cuenta que recibe el cobro automático de las ventas de cada medio de pago */
@Component({
  standalone: false,
  selector: 'app-payment-methods',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './payment-methods.component.html',
})
export class PaymentMethodsComponent implements OnInit {
  paymentMethods: PaymentMethodAccount[] = [];
  accounts: FinancialAccount[] = [];
  /** Cuentas elegidas en pantalla, por id de medio de pago */
  selected: Record<number, number | null> = {};

  constructor(
    readonly titleService: Title,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.titleService.setTitle('Finanzas - Medios de pago');
  }

  ngOnInit(): void {
    this.spinner.show();
    forkJoin({
      methods: this.api.get<ApiResponse<PaymentMethodAccount[]>>(
        ApiRequest.financePaymentMethods,
      ),
      accounts: this.api.getWithParams<ApiResponse<FinancialAccount[]>>(
        ApiRequest.financeAccounts,
        { active: 'true' },
      ),
    }).subscribe({
      next: ({ methods, accounts }) => {
        this.accounts = accounts.data;
        this.paymentMethods = methods.data;
        for (const m of methods.data) this.selected[m.id] = m.accountId;
        this.spinner.hide();
      },
      error: () => this.spinner.hide(),
    });
  }

  hasChanged(method: PaymentMethodAccount): boolean {
    return this.selected[method.id] !== method.accountId;
  }

  save(method: PaymentMethodAccount): void {
    const accountId = this.selected[method.id];
    this.spinner.show();
    this.api
      .put<ApiResponse<PaymentMethodAccount>>(
        `${ApiRequest.financePaymentMethods}/${method.id}`,
        { cuenta_id: accountId },
      )
      .subscribe({
        next: (resp) => {
          this.spinner.hide();
          method.accountId = accountId;
          this.alertSV.alertBasic('Éxito', resp.serverResponseMessage, 'success');
        },
        error: (err) => {
          this.spinner.hide();
          this.alertSV.alertBasic(
            'Error',
            mensajeDeError(err, 'No se pudo guardar el medio de pago'),
            'error',
          );
        },
      });
  }
}
