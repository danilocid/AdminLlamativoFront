import { AccountSummary, CategorySummary } from './finance.model';

/** Totales de un año en el reporte anual */
export interface AnnualReportYear {
  year: number;
  sales: {
    count: number;
    total: number;
    cost: number;
    extraCosts: number;
    /** Ventas menos costo y costos extra */
    profit: number;
    /** Ventas menos el costo de las facturas de compra */
    netProfit: number;
    margin: number;
    averageTicket: number;
  };
  /** `null` si no se cargó ningún mes */
  taxesPaid: number | null;
  documents: { id: number; name: string; count: number; total: number }[];
  purchases: { count: number; total: number; cost: number };
  receptions: {
    count: number;
    units: number;
    netCost: number;
    totalCost: number;
  };
  adjustments: {
    count: number;
    unitsIn: number;
    unitsOut: number;
    totalCost: number;
  };
  /** `null` si el backend no pudo obtenerlas */
  finances: {
    accounts: AccountSummary[];
    categories: CategorySummary[];
    totals: {
      openingBalance: number;
      income: number;
      expenses: number;
      netFlow: number;
      closingBalance: number;
    };
  } | null;
}

/** `GET /reports/annual/:year`: del año pedido hacia atrás */
export interface AnnualReport {
  year: number;
  years: AnnualReportYear[];
}
