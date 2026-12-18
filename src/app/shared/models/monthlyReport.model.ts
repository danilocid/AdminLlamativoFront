import { Purchase } from './purchase.model';

export interface SalesData {
  id: number;
  name: string;
  currentMonth: number;
  currentMonthCount: number;
  previousMonth: number;
  previousMonthCount: number;
  previousYear: number;
  previousYearCount: number;
}

export interface SalesResponse {
  sales: SalesData[];
  totalCurrentMonth: number;
  totalPreviousMonth: number;
  totalPreviousYear: number;
  countCurrentMonth: number;
  countPreviousMonth: number;
  countPreviousYear: number;
  totalCurrentMonthCost: number | null;
  totalPreviousMonthCost: number | null;
  totalPreviousYearCost: number | null;
  totalGrossCurrentMonth: number | null;
  totalGrossPreviousMonth: number | null;
  totalGrossPreviousYear: number | null;
  totalCurrentMonthExtraCosts: number | null;
  totalPreviousMonthExtraCosts: number | null;
  totalPreviousYearExtraCosts: number | null;
  // Acumulado anual
  totalYear: number;
  countYear: number;
  totalCostYear: number | null;
  totalGrossYear: number | null;
  totalExtraCostsYear: number | null;
  // Acumulado año anterior (enero al mismo mes)
  totalYearPrev: number;
  countYearPrev: number;
  totalCostYearPrev: number | null;
  totalGrossYearPrev: number | null;
  totalExtraCostsYearPrev: number | null;
  // Compras del mes
  purchasesCurrentMonth: number;
  purchasesPreviousMonth: number;
  purchasesPreviousYear: number;
  purchasesYear: number;
  purchasesYearPrev: number;
  // Ganancia neta (ventas - costos facturas de compras)
  netProfitCurrentMonth: number;
  netProfitPreviousMonth: number;
  netProfitPreviousYear: number;
  netProfitYear: number;
  netProfitYearPrev: number;
}

export interface MonthlyReportResponse {
  serverResponseCode: number;
  serverResponseMessage: string;
  data: SalesResponse;
}

/** Tipo de dato de reporte (`tipo_dato_resumen`) */
export interface ReportDataType {
  id: number;
  dato: string;
  orden: number;
  activo: boolean;
  isNumber: boolean;
  /** Columna tinyint: llega como 0/1 */
  isMoney: boolean | number;
}

/** Dato de reporte cargado para un mes (`datos_resumen`) */
export interface ReportData {
  id: number;
  mes: number;
  año: number;
  reportDataType: ReportDataType;
  /** Se guarda como texto (varchar) */
  dato: string;
}

/** Cantidad y montos de compras de un mes */
export interface TotalesComprasMes {
  count: number;
  total: number;
  totalCost: number;
}

/** `GET /purchases/report`: compras del mes y totales contra el mes anterior */
export interface PurchasesReport {
  purchases: Purchase[];
  totals: {
    currentMonth: TotalesComprasMes;
    previousMonth: TotalesComprasMes;
  };
}

export interface PurchasesTotals {
  currentMonthCount: number;
  currentMonthTotal: number;
  currentMonthTotalCost: number;
  previousMonthCount: number;
  previousMonthTotal: number;
  previousMonthTotalCost: number;
}

export interface RecepcionesTotals {
  count: number;
  costoNeto: number;
  costoImp: number;
  costoTotal: number;
  unidades: number;
}

export interface AjustesTotals {
  count: number;
  entradas: number;
  salidas: number;
  costoNeto: number;
  costoImp: number;
  costoTotal: number;
}

export interface ReportDataItem {
  title: string;
  /** Número si el dato es numérico; el texto tal cual si no */
  value: number | string;
  isMoney: boolean;
  previousValue?: number | string;
  variation?: number;
  hasComparison?: boolean;
}
