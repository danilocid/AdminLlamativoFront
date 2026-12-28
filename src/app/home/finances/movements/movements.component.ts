import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { forkJoin } from 'rxjs';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  FinancialAccount,
  FinancialMovement,
  MovementCategory,
  FinancialMovementType,
  displayDate,
  mensajeDeError,
} from 'src/app/shared/models';
import {
  ApiService,
  ParametrosConsulta,
} from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import { DateRange, periodRange } from 'src/app/shared/utils/date-periods';

interface MovementFilters {
  account: number | null;
  type: FinancialMovementType | '';
  category: number | null;
  range: DateRange;
  param: string;
}

/** Filtros iniciales: todo el mes en curso */
const defaultFilters = (): MovementFilters => ({
  account: null,
  type: '',
  category: null,
  range: periodRange('currentMonth'),
  param: '',
});

/** Movimientos de dinero con filtros (cartola de una cuenta) */
@Component({
  standalone: false,
  selector: 'app-movements',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './movements.component.html',
})
export class MovementsComponent implements OnInit {
  movements: FinancialMovement[] = [];
  accounts: FinancialAccount[] = [];
  categories: MovementCategory[] = [];
  filters: MovementFilters = defaultFilters();
  /** Rango de fechas de los movimientos que se están mostrando */
  loadedRange: DateRange | null = null;
  page = 1;
  readonly pageSize = 10;
  total = 0;
  loading = false;

  showForm = false;
  editedMovement: FinancialMovement | null = null;
  newMovementType: FinancialMovementType = 'egreso';

  readonly displayDate = displayDate;

  constructor(
    readonly titleService: Title,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
    readonly route: ActivatedRoute,
    readonly router: Router,
  ) {
    this.titleService.setTitle('Finanzas - Movimientos');
  }

  ngOnInit(): void {
    const accountId = Number(this.route.snapshot.queryParamMap.get('cuenta'));
    if (accountId) this.filters.account = accountId;

    forkJoin({
      accounts: this.api.get<ApiResponse<FinancialAccount[]>>(
        ApiRequest.financeAccounts,
      ),
      categories: this.api.get<ApiResponse<MovementCategory[]>>(
        ApiRequest.financeCategories,
      ),
    }).subscribe(({ accounts, categories }) => {
      this.accounts = accounts.data;
      this.categories = categories.data;
    });

    this.load();
  }

  /** Cuenta elegida en el filtro (para mostrar su saldo) */
  get filteredAccount(): FinancialAccount | undefined {
    return this.accounts.find((a) => a.id === this.filters.account);
  }

  get filterCategories(): MovementCategory[] {
    const type = this.filters.type;
    return this.categories.filter(
      (c) => !type || type === 'transferencia' || c.tipo === type,
    );
  }

  /**
   * Signo del movimiento: positivo si entra dinero. Con una cuenta filtrada,
   * una transferencia suma o resta según si llega a esa cuenta o sale de ella.
   */
  sign(m: FinancialMovement): 1 | -1 | 0 {
    if (m.tipo === 'ingreso') return 1;
    if (m.tipo === 'egreso') return -1;
    if (!this.filters.account) return 0;
    return m.cuenta_destino?.id === this.filters.account ? 1 : -1;
  }

  /** Al aplicar un rango en el calendario se recarga la lista */
  onRangeChange(range: DateRange): void {
    this.filters.range = range;
    this.search();
  }

  /** Texto del rango, ej: "01-12-2026 al 31-12-2026" */
  rangeLabel(range: DateRange | null): string {
    if (!range || (!range.from && !range.to)) return 'Todas las fechas';
    if (!range.to) return `Desde el ${this.displayDate(range.from)}`;
    if (!range.from) return `Hasta el ${this.displayDate(range.to)}`;
    return `${this.displayDate(range.from)} al ${this.displayDate(range.to)}`;
  }

  search(): void {
    this.page = 1;
    // La cuenta queda en la URL para volver a la misma cartola
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { cuenta: this.filters.account || null },
      replaceUrl: true,
    });
    this.load();
  }

  clearFilters(): void {
    this.filters = defaultFilters();
    this.search();
  }

  load(): void {
    const f = this.filters;
    const params: ParametrosConsulta = { page: this.page };
    if (f.account) params['account'] = f.account;
    if (f.type) params['type'] = f.type;
    if (f.category) params['category'] = f.category;
    if (f.range.from) params['from'] = f.range.from;
    if (f.range.to) params['to'] = f.range.to;
    if (f.param.trim()) params['param'] = f.param.trim();

    this.loading = true;
    this.loadedRange = { ...f.range };
    this.api
      .getWithParams<ApiResponse<FinancialMovement[]>>(
        ApiRequest.financeMovements,
        params,
      )
      .subscribe({
        next: (resp) => {
          this.movements = resp.data;
          this.total = resp.count ?? 0;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  changePage(page: number): void {
    this.page = page;
    this.load();
  }

  newMovement(type: FinancialMovementType): void {
    this.editedMovement = null;
    this.newMovementType = type;
    this.showForm = true;
  }

  editMovement(m: FinancialMovement): void {
    this.editedMovement = m;
    this.showForm = true;
  }

  /** Ruta de la venta que originó el ingreso, si no se registró a mano */
  saleLink(m: FinancialMovement): (string | number)[] | null {
    if (m.venta_id) return ['/ventas/ver', m.venta_id];
    if (m.venta_ml_id) return ['/mercado-libre/ventas-ml/ver', m.venta_ml_id];
    return null;
  }

  onFormClosed(saved: boolean): void {
    this.showForm = false;
    if (saved) this.reloadAll();
  }

  async deleteMovement(m: FinancialMovement): Promise<void> {
    const confirmed = await this.alertSV.confirm(
      'Eliminar movimiento',
      `¿Eliminar el ${m.tipo} de $${m.monto.toLocaleString('es-CL')} del ${this.displayDate(m.fecha)}? ${
        m.venta_ml_id
          ? 'La venta de Mercado Libre volverá a quedar por liberar.'
          : m.venta_id
            ? `La venta #${m.venta_id} volverá a quedar por cobrar.`
            : 'No se puede deshacer.'
      }`,
      'Eliminar',
    );
    if (!confirmed) return;

    this.spinner.show();
    this.api
      .delete<ApiResponse<{ id: number }>>(
        `${ApiRequest.financeMovements}/${m.id}`,
      )
      .subscribe({
        next: (resp) => {
          this.spinner.hide();
          this.alertSV.alertBasic('Éxito', resp.serverResponseMessage, 'success');
          if (this.movements.length === 1 && this.page > 1) this.page--;
          this.reloadAll();
        },
        error: (err) => {
          this.spinner.hide();
          this.alertSV.alertBasic(
            'Error',
            mensajeDeError(err, 'No se pudo eliminar el movimiento'),
            'error',
          );
        },
      });
  }

  /** Movimientos y saldos de las cuentas */
  private reloadAll(): void {
    this.load();
    this.api
      .get<ApiResponse<FinancialAccount[]>>(ApiRequest.financeAccounts)
      .subscribe((resp) => (this.accounts = resp.data));
  }
}
