import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ACCOUNT_TYPES,
  ApiResponse,
  FinancialAccount,
  mensajeDeError,
  todayAsString,
} from 'src/app/shared/models';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';

/** Modal para crear o editar una cuenta (banco, billetera, efectivo, ...) */
@Component({
  standalone: false,
  selector: 'app-account-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './account-form.component.html',
})
export class AccountFormComponent implements OnChanges {
  @Input() show = false;
  /** Cuenta a editar; null para crear una nueva */
  @Input() account: FinancialAccount | null = null;
  /** Emite true si se guardó */
  @Output() closed = new EventEmitter<boolean>();

  readonly accountTypes = ACCOUNT_TYPES;
  form: FormGroup;

  constructor(
    readonly fb: FormBuilder,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      tipo: ['banco', Validators.required],
      saldo_inicial: [0, Validators.required],
      fecha_saldo_inicial: [todayAsString(), Validators.required],
      activa: [true],
      observaciones: ['', Validators.maxLength(255)],
    });
  }

  ngOnChanges(): void {
    if (!this.show) return;
    const a = this.account;
    this.form.reset({
      nombre: a?.nombre ?? '',
      tipo: a?.tipo ?? 'banco',
      saldo_inicial: a?.saldo_inicial ?? 0,
      fecha_saldo_inicial: a?.fecha_saldo_inicial ?? todayAsString(),
      activa: a ? Boolean(a.activa) : true,
      observaciones: a?.observaciones ?? '',
    });
  }

  isInvalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.touched && control.invalid;
  }

  close(saved = false): void {
    this.closed.emit(saved);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const v = this.form.value;
    const body = {
      nombre: String(v.nombre).trim(),
      tipo: v.tipo,
      saldo_inicial: Math.round(+v.saldo_inicial || 0),
      fecha_saldo_inicial: v.fecha_saldo_inicial,
      activa: !!v.activa,
      observaciones: v.observaciones?.trim() || null,
    };

    const request = this.account
      ? this.api.put<ApiResponse<FinancialAccount>>(
          `${ApiRequest.financeAccounts}/${this.account.id}`,
          body,
        )
      : this.api.post<ApiResponse<FinancialAccount>>(
          ApiRequest.financeAccounts,
          body,
        );

    this.spinner.show();
    request.subscribe({
      next: (resp) => {
        this.spinner.hide();
        this.alertSV.alertBasic('Éxito', resp.serverResponseMessage, 'success');
        this.close(true);
      },
      error: (err) => {
        this.spinner.hide();
        this.alertSV.alertBasic(
          'Error',
          mensajeDeError(err, 'No se pudo guardar la cuenta'),
          'error',
        );
      },
    });
  }
}
