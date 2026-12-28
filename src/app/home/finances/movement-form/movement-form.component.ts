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
import { forkJoin } from 'rxjs';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  FinancialAccount,
  FinancialMovement,
  MovementCategory,
  FinancialMovementType,
  SaveMovementBody,
  mensajeDeError,
  todayAsString,
} from 'src/app/shared/models';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';

/** Modal para registrar o editar un ingreso, egreso o transferencia */
@Component({
  standalone: false,
  selector: 'app-movement-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './movement-form.component.html',
})
export class MovementFormComponent implements OnChanges {
  @Input() show = false;
  /** Movimiento a editar; null para uno nuevo */
  @Input() movement: FinancialMovement | null = null;
  /** Tipo y cuenta con que parte un movimiento nuevo */
  @Input() initialType: FinancialMovementType = 'egreso';
  @Input() initialAccount: number | null = null;
  /** Emite true si se guardó */
  @Output() closed = new EventEmitter<boolean>();

  form: FormGroup;
  accounts: FinancialAccount[] = [];
  categories: MovementCategory[] = [];

  constructor(
    readonly fb: FormBuilder,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.form = this.fb.group({
      tipo: ['egreso', Validators.required],
      cuenta_id: [null, Validators.required],
      cuenta_destino_id: [null],
      categoria_id: [null],
      fecha: [todayAsString(), Validators.required],
      monto: [null, [Validators.required, Validators.min(1)]],
      descripcion: ['', Validators.maxLength(255)],
    });

    // Al cambiar el tipo, lo que no corresponde se limpia
    this.form.get('tipo')!.valueChanges.subscribe((type: FinancialMovementType) => {
      if (type === 'transferencia') {
        this.form.patchValue({ categoria_id: null }, { emitEvent: false });
      } else {
        this.form.patchValue({ cuenta_destino_id: null }, { emitEvent: false });
        const category = this.categories.find(
          (c) => c.id === +this.form.value.categoria_id,
        );
        if (category && category.tipo !== type) {
          this.form.patchValue({ categoria_id: null }, { emitEvent: false });
        }
      }
    });
  }

  get type(): FinancialMovementType {
    return this.form.get('tipo')!.value;
  }

  get isTransfer(): boolean {
    return this.type === 'transferencia';
  }

  /** Categorías que calzan con el tipo elegido (más la del movimiento editado) */
  get categoriesForType(): MovementCategory[] {
    return this.categories.filter(
      (c) =>
        c.tipo === this.type &&
        (c.activa || c.id === this.movement?.categoria?.id),
    );
  }

  /** Cuentas activas, más las del movimiento editado aunque estén inactivas */
  get availableAccounts(): FinancialAccount[] {
    const used = [
      this.movement?.cuenta?.id,
      this.movement?.cuenta_destino?.id,
    ];
    return this.accounts.filter((a) => a.activa || used.includes(a.id));
  }

  ngOnChanges(): void {
    if (!this.show) return;

    const m = this.movement;
    this.form.reset({
      tipo: m?.tipo ?? this.initialType,
      cuenta_id: m?.cuenta?.id ?? this.initialAccount,
      cuenta_destino_id: m?.cuenta_destino?.id ?? null,
      categoria_id: m?.categoria?.id ?? null,
      fecha: m?.fecha ?? todayAsString(),
      monto: m?.monto ?? null,
      descripcion: m?.descripcion ?? '',
    });

    this.spinner.show();
    forkJoin({
      accounts: this.api.get<ApiResponse<FinancialAccount[]>>(
        ApiRequest.financeAccounts,
      ),
      categories: this.api.get<ApiResponse<MovementCategory[]>>(
        ApiRequest.financeCategories,
      ),
    }).subscribe({
      next: ({ accounts, categories }) => {
        this.accounts = accounts.data;
        this.categories = categories.data;
        this.spinner.hide();
      },
      error: () => this.spinner.hide(),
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
    if (this.isTransfer) {
      if (!v.cuenta_destino_id) {
        this.alertSV.alertBasic('Atención', 'Indica la cuenta de destino.', 'warning');
        return;
      }
      if (+v.cuenta_destino_id === +v.cuenta_id) {
        this.alertSV.alertBasic(
          'Atención',
          'La cuenta de destino debe ser distinta a la de origen.',
          'warning',
        );
        return;
      }
    }

    const body: SaveMovementBody = {
      tipo: v.tipo,
      cuenta_id: +v.cuenta_id,
      cuenta_destino_id: this.isTransfer ? +v.cuenta_destino_id : null,
      categoria_id: !this.isTransfer && v.categoria_id ? +v.categoria_id : null,
      fecha: v.fecha,
      monto: Math.round(+v.monto),
      descripcion: v.descripcion?.trim() || null,
    };

    const request = this.movement
      ? this.api.put<ApiResponse<FinancialMovement>>(
          `${ApiRequest.financeMovements}/${this.movement.id}`,
          body,
        )
      : this.api.post<ApiResponse<FinancialMovement>>(
          ApiRequest.financeMovements,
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
          mensajeDeError(err, 'No se pudo guardar el movimiento'),
          'error',
        );
      },
    });
  }
}
