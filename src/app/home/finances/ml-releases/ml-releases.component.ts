import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  FinancialAccount,
  PendingMlRelease,
  PendingMlReleases,
  displayDate,
  mensajeDeError,
  todayAsString,
} from 'src/app/shared/models';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';

interface ReleaseForm {
  cuenta_id: number | null;
  fecha: string;
  monto: number | null;
}

/** Ventas de Mercado Libre pagadas cuyo dinero todavía no se libera */
@Component({
  standalone: false,
  selector: 'app-ml-releases',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './ml-releases.component.html',
})
export class MlReleasesComponent implements OnInit {
  pending: PendingMlReleases | null = null;
  accounts: FinancialAccount[] = [];
  includeOlder = false;

  /** Venta que se está liberando (null: formulario cerrado) */
  sale: PendingMlRelease | null = null;
  form: ReleaseForm = { cuenta_id: null, fecha: '', monto: null };

  /** Última fecha que se acepta para la liberación */
  today = todayAsString();

  readonly displayDate = displayDate;

  constructor(
    readonly titleService: Title,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.titleService.setTitle('Finanzas - Por liberar');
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
      .getWithParams<ApiResponse<PendingMlReleases>>(
        `${ApiRequest.financeMlReleases}/pending`,
        { includeOlder: String(this.includeOlder) },
      )
      .subscribe({
        next: (resp) => {
          this.pending = resp.data;
          this.spinner.hide();
        },
        error: () => this.spinner.hide(),
      });
  }

  open(sale: PendingMlRelease): void {
    this.sale = sale;
    this.today = todayAsString();
    this.form = {
      cuenta_id: this.pending?.accountId ?? null,
      fecha: this.today,
      monto: sale.expected || null,
    };
  }

  close(): void {
    this.sale = null;
  }

  save(): void {
    if (!this.sale) return;
    const { cuenta_id, fecha, monto } = this.form;
    const amount = Math.round(Number(monto));
    if (!cuenta_id || !fecha || !(amount > 0)) {
      this.alertSV.alertBasic(
        'Atención',
        'Indica la cuenta, la fecha y un monto mayor a 0.',
        'warning',
      );
      return;
    }
    if (fecha > this.today) {
      this.alertSV.alertBasic(
        'Atención',
        'La fecha de la liberación no puede ser futura.',
        'warning',
      );
      return;
    }

    this.spinner.show();
    this.api
      .post<ApiResponse<{ id: number }>>(ApiRequest.financeMlReleases, {
        venta_ml_id: this.sale.id,
        cuenta_id,
        fecha,
        monto: amount,
      })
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
            mensajeDeError(err, 'No se pudo registrar la liberación'),
            'error',
          );
        },
      });
  }
}
