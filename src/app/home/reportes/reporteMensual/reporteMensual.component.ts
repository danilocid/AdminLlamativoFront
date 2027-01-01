import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { sinAlertaGlobal } from 'src/app/shared/interceptors/error.interceptor';
import { ApiRequest } from 'src/app/shared/constants';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import { PdfGeneratorService } from 'src/app/shared/services/pdf-generator.service';
import {
  MonthlyReportResponse,
  SalesData,
  SalesResponse,
  ReportDataItem,
} from 'src/app/shared/models/monthlyReport.model';
import { ListStateService } from 'src/app/shared/services/list-state.service';
import packageJson from '../../../../../package.json';
import { AjustesTotals, ApiResponse, Purchase, PurchasesReport, RecepcionesTotals, Reception, ReportData, MonthlyFinanceSummary } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-reporte-mensual',
  templateUrl: './reporteMensual.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./reporteMensual.component.css'],
})
export class ReporteMensualComponent implements OnInit {
  /** Clave en localStorage donde se guarda el período seleccionado */
  static readonly LIST_STATE_KEY = 'reporte-mensual';

  dateForm!: FormGroup;
  month!: number;
  year!: number;
  data: ReportDataItem[] = [];
  compras: Purchase[] = [];
  haveData = false;
  showAddForm = false;
  salesData: SalesData[] = [];
  salesResponse: SalesResponse | null = null;
  yearList: number[] = [];
  version: string = packageJson.version;

  currentMonthCount = 0;
  currentMonthTotal = 0;
  currentMonthTotalCost = 0;

  previousMonthCount = 0;
  previousMonthTotal = 0;
  previousMonthTotalCost = 0;

  recepciones: Reception[] = [];
  recepcionesTotals: RecepcionesTotals = {
    count: 0,
    costoNeto: 0,
    costoImp: 0,
    costoTotal: 0,
    unidades: 0,
  };

  ajustesTotals: AjustesTotals = {
    count: 0,
    entradas: 0,
    salidas: 0,
    costoNeto: 0,
    costoImp: 0,
    costoTotal: 0,
  };

  /** Saldos de cuentas e ingresos/egresos del mes (módulo de finanzas) */
  financeSummary: MonthlyFinanceSummary | null = null;

  constructor(
    readonly titleService: Title,
    readonly spinner: NgxSpinnerService,
    readonly router: Router,
    readonly alertSV: AlertService,
    readonly fb: FormBuilder,
    readonly apiService: ApiService,
    readonly listStateSV: ListStateService,
    private pdfGenerator: PdfGeneratorService,
  ) {
    this.titleService.setTitle('Reporte mensual');
  }
  ngOnInit() {
    const date = new Date();
    const currentYear = date.getFullYear();
    const state = this.listStateSV.load<{ month: number; year: number }>(
      ReporteMensualComponent.LIST_STATE_KEY,
    );
    // Se restaura el período consultado la última vez
    this.month = state?.extra?.['month'] ?? date.getMonth() + 1;
    this.year = state?.extra?.['year'] ?? currentYear;
    //add years to list, from 2023 to current year (siempre incluyendo el año restaurado)
    for (let i = 2023; i <= Math.max(currentYear, this.year); i++) {
      this.yearList.push(i);
    }

    this.dateForm = this.fb.group({
      month: [this.month],
      year: [this.year],
    });

    this.spinner.show();
    this.submit();
  }

  submit() {
    // Limpiar datos previos
    this.compras = [];
    this.data = [];
    this.recepciones = [];
    this.financeSummary = null;
    this.haveData = false;

    this.spinner.show();

    const month = this.dateForm.value.month;
    const year = this.dateForm.value.year;

    // Se persiste el período para restaurarlo la próxima vez
    this.listStateSV.save(ReporteMensualComponent.LIST_STATE_KEY, {
      page: 1,
      extra: { month: +month, year: +year },
    });

    // Calcular mes anterior
    let previousMonth = month - 1;
    let previousYear = year;
    if (previousMonth === 0) {
      previousMonth = 12;
      previousYear = year - 1;
    }

    // Ejecutar todas las llamadas en paralelo (incluyendo mes anterior)
    forkJoin({
      reporteMensual: this.apiService.get<MonthlyReportResponse>(
        `${ApiRequest.getReporteMensual}/${month}/${year}`,
      ),
      compras: this.apiService.getWithParams<ApiResponse<PurchasesReport>>(
        ApiRequest.getComprasReporte,
        { month, year },
      ),
      reportData: this.apiService.get<ApiResponse<ReportData[]>>(
        `${ApiRequest.getReportData}/${month}/${year}`,
      ),
      reportDataPrevious: this.apiService.get<ApiResponse<ReportData[]>>(
        `${ApiRequest.getReportData}/${previousMonth}/${previousYear}`,
      ),
      recepciones: this.apiService.get<
        ApiResponse<{ receptions: Reception[]; totals: RecepcionesTotals }>
      >(`${ApiRequest.getRecepcionesReporte}/${month}/${year}`),
      ajustes: this.apiService.get<
        ApiResponse<{ totals?: AjustesTotals } | null>
      >(`${ApiRequest.getInventarioReporte}/${month}/${year}`),
      // Si el resumen financiero falla, el resto del reporte se muestra igual (sin la sección)
      financeSummary: this.apiService
        .get<ApiResponse<MonthlyFinanceSummary>>(
          `${ApiRequest.financeSummary}/${month}/${year}`,
          { context: sinAlertaGlobal() },
        )
        .pipe(catchError(() => of(null))),
    }).subscribe({
      next: (results) => {
        // Actualizar mes y año
        this.month = month - 1;
        this.year = year;

        // Procesar datos de ventas (reporteMensual)
        const salesResult = results.reporteMensual;
        this.salesData = salesResult.data.sales;
        this.salesResponse = salesResult.data;

        // Procesar datos de compras
        const comprasResult = results.compras;
        this.compras = comprasResult.data.purchases;
        this.currentMonthCount = comprasResult.data.totals.currentMonth.count;
        this.currentMonthTotal = comprasResult.data.totals.currentMonth.total;
        this.currentMonthTotalCost =
          comprasResult.data.totals.currentMonth.totalCost;
        this.previousMonthCount = comprasResult.data.totals.previousMonth.count;
        this.previousMonthTotal = comprasResult.data.totals.previousMonth.total;
        this.previousMonthTotalCost =
          comprasResult.data.totals.previousMonth.totalCost;

        // Procesar datos adicionales (reportData) del mes actual y anterior
        const reportDataResult = results.reportData;
        const reportDataPreviousResult = results.reportDataPrevious;

        // Crear mapa de datos del mes anterior por tipo
        const previousDataMap = new Map<string, number | string>();
        if (
          reportDataPreviousResult.data &&
          reportDataPreviousResult.data.length > 0
        ) {
          reportDataPreviousResult.data.forEach((element) => {
            const key = element.reportDataType.dato;
            previousDataMap.set(key, element.dato);
          });
        }

        if (reportDataResult.data.length === 0) {
          this.haveData = false;
        } else {
          this.haveData = true;
          reportDataResult.data.forEach((element) => {
            const title =
              element.reportDataType.dato.charAt(0).toUpperCase() +
              element.reportDataType.dato.slice(1);
            const currentValue = element.dato;
            const previousValue = previousDataMap.get(
              element.reportDataType.dato,
            );

            let variation: number | undefined;
            // Los datos se guardan como texto: se comparan como número
            const actual = Number(currentValue);
            const anterior = Number(previousValue);
            if (previousValue !== undefined && anterior !== 0) {
              variation = ((actual - anterior) / anterior) * 100;
              variation = parseFloat(variation.toFixed(2));
            }

            this.data.push({
              title,
              value: currentValue,
              isMoney: element.reportDataType.isMoney == 1,
              previousValue,
              variation,
              hasComparison: previousValue !== undefined,
            });
          });
        }

        // Procesar recepciones
        const recepcionesResult = results.recepciones;
        this.recepciones = recepcionesResult.data.receptions;
        this.recepcionesTotals = recepcionesResult.data.totals;

        // Procesar ajustes de inventario
        const ajustesResult = results.ajustes;
        if (ajustesResult?.data?.totals) {
          this.ajustesTotals = ajustesResult.data.totals;
        }

        // Procesar resumen financiero
        this.financeSummary = results.financeSummary?.data ?? null;

        this.spinner.hide();
      },
      error: (error: unknown) => {
        console.warn('Error al cargar datos del reporte:', error);
        this.spinner.hide();
      },
    });
  }

  generatePdf() {
    this.pdfGenerator.generateMonthlyReportPdf(
      this.month,
      this.year,
      this.data,
      this.compras,
      {
        currentMonthCount: this.currentMonthCount,
        currentMonthTotal: this.currentMonthTotal,
        currentMonthTotalCost: this.currentMonthTotalCost,
        previousMonthCount: this.previousMonthCount,
        previousMonthTotal: this.previousMonthTotal,
        previousMonthTotalCost: this.previousMonthTotalCost,
      },
      this.salesData,
      this.salesResponse,
      this.recepciones,
      this.recepcionesTotals,
      this.ajustesTotals,
      this.version,
      this.financeSummary,
    );
  }

  /** El reporte anual se ofrece con enero seleccionado (el select entrega texto) */
  get showAnnualReport(): boolean {
    return Number(this.dateForm.value.month) === 1;
  }

  /** En enero se revisa el año que acaba de cerrar */
  get annualReportYear(): number {
    return Number(this.dateForm.value.year) - 1;
  }

  onCloseAgregarDatos(guardado: boolean) {
    this.showAddForm = false;
    if (guardado) {
      this.submit();
    }
  }

  showForm() {
    this.showAddForm = !this.showAddForm;
  }

  calculatePercentageVariation(
    currentMonth: number,
    previousMonthOrYear: number,
  ): number {
    if (previousMonthOrYear === 0) {
      return 0; // Retorna 0 si no se puede calcular
    }
    const variation =
      ((currentMonth - previousMonthOrYear) / previousMonthOrYear) * 100;
    return parseFloat(variation.toFixed(2)); // Limita a dos decimales
  }
}
