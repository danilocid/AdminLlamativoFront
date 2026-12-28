import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  FinancialAccount,
  Receivable,
  Receivables,
  displayDate,
  mensajeDeError,
  todayAsString,
} from 'src/app/shared/models';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';

/** Ventas directas que se dejaron pendientes de pago */
@Component({
  standalone: false,
  selector: 'app-receivables',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './receivables.component.html',
})
export class ReceivablesComponent implements OnInit {
  receivables: Receivables | null = null;
  accounts: FinancialAccount[] = [];

  /** Venta cuyo pago se está registrando (null: formulario cerrado) */
  sale: Receivable | null = null;
  form: { cuenta_id: number | null; fecha: string } = {
    cuenta_id: null,
    fecha: '',
  };

  /** Última fecha que se acepta para el pago */
  today = todayAsString();

  readonly displayDate = displayDate;

  constructor(
    readonly titleService: Title,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.titleService.setTitle('Finanzas - Por cobrar');
  }

  ngOnInit(): void {
    this.load();
    this.api
      .getWithParams<ApiResponse<FinancialAccount[]>>(
        ApiRequest.financeAccounts,
        { active: 'true' },
      )
      .subscribe((resp) => (this.accounts = resp.data));
  }

  load(): void {
    this.spinner.show();
    this.api
      .get<ApiResponse<Receivables>>(ApiRequest.financeReceivables)
      .subscribe({
        next: (resp) => {
          this.receivables = resp.data;
          this.spinner.hide();
        },
        error: () => this.spinner.hide(),
      });
  }

  open(sale: Receivable): void {
    this.sale = sale;
    this.today = todayAsString();
    this.form = { cuenta_id: sale.accountId, fecha: this.today };
  }

  close(): void {
    this.sale = null;
  }

  save(): void {
    if (!this.sale) return;
    if (!this.form.cuenta_id || !this.form.fecha) {
      this.alertSV.alertBasic(
        'Atención',
        'Indica la cuenta y la fecha del pago.',
        'warning',
      );
      return;
    }
    if (this.form.fecha > this.today) {
      this.alertSV.alertBasic(
        'Atención',
        'La fecha del pago no puede ser futura.',
        'warning',
      );
      return;
    }

    this.spinner.show();
    this.api
      .post<ApiResponse<{ id: number }>>(
        `${ApiRequest.financeReceivables}/${this.sale.id}/payment`,
        this.form,
      )
      .subscribe({
        next: (resp) => {
          this.spinner.hide();
          this.alertSV.alertBasic('Éxito', resp.serverResponseMessage, 'success');
          this.close();
          this.load();
        },
        error: (err) => {
          this.spinner.hide();
          this.alertSV.alertBasic(
            'Error',
            mensajeDeError(err, 'No se pudo registrar el pago'),
            'error',
          );
        },
      });
  }
}
