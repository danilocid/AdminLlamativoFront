// Los campos en español corresponden a columnas de la base de datos

export type AccountType = 'banco' | 'billetera' | 'efectivo' | 'inversion' | 'otro';
export type CategoryType = 'ingreso' | 'egreso';
export type FinancialMovementType = 'ingreso' | 'egreso' | 'transferencia';

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'banco', label: 'Banco' },
  { value: 'billetera', label: 'Billetera digital' },
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'inversion', label: 'Inversión' },
  { value: 'otro', label: 'Otro' },
];

export const accountTypeLabel = (type: string): string =>
  ACCOUNT_TYPES.find((t) => t.value === type)?.label ?? type;

/** Cuenta (`GET /finances/accounts`): `balance` es el saldo actual */
export interface FinancialAccount {
  id: number;
  nombre: string;
  tipo: AccountType;
  saldo_inicial: number;
  /** YYYY-MM-DD */
  fecha_saldo_inicial: string;
  activa: boolean | number;
  observaciones: string | null;
  balance?: number;
}

export interface MovementCategory {
  id: number;
  nombre: string;
  tipo: CategoryType;
  activa: boolean | number;
}

export interface FinancialMovement {
  id: number;
  tipo: FinancialMovementType;
  cuenta: FinancialAccount;
  cuenta_destino: FinancialAccount | null;
  categoria: MovementCategory | null;
  /** YYYY-MM-DD */
  fecha: string;
  monto: number;
  descripcion: string | null;
  usuario: number;
  /** Venta que generó el ingreso; null si se registró a mano */
  venta_id: number | null;
  /** Venta de Mercado Libre cuyo dinero liberado registra el ingreso */
  venta_ml_id: number | null;
  /** false: cobro hecho al vender, que no se puede eliminar */
  deletable: boolean;
}

/** Venta directa pendiente de pago */
export interface Receivable {
  id: number;
  client: string;
  /** Tipo y número de documento */
  document: string;
  /** YYYY-MM-DD */
  date: string;
  total: number;
  /** Cuenta que se propone: la de su medio de pago */
  accountId: number | null;
}

/** `GET /finances/receivables` */
export interface Receivables {
  total: number;
  sales: Receivable[];
}

/** Estado de pago en `GET /sales/:id` (null si Finanzas no lo sabe) */
export interface SalePayment {
  status: 'pending' | 'paid';
  /** YYYY-MM-DD; null si está pendiente */
  date: string | null;
  account: string | null;
}

/** Venta de Mercado Libre pagada que aún no se libera */
export interface PendingMlRelease {
  id: number;
  shipmentId: string;
  buyer: string;
  /** YYYY-MM-DD */
  date: string;
  total: number;
  commission: number;
  shipping: number;
  /** Estimado a recibir: total menos comisión y envío */
  expected: number;
}

/** `GET /finances/ml-releases/pending` */
export interface PendingMlReleases {
  /** Cuenta que se propone para recibir el dinero */
  accountId: number | null;
  /** Fecha desde la que se listan ventas (inicio de esa cuenta) */
  since: string | null;
  totalExpected: number;
  sales: PendingMlRelease[];
}

/** `GET /finances/payment-methods`: cuenta que recibe sus ventas (null = sin cobro) */
export interface PaymentMethodAccount {
  id: number;
  name: string;
  accountId: number | null;
}

/** Cuerpo de `POST/PUT /finances/movements` */
export interface SaveMovementBody {
  tipo: FinancialMovementType;
  cuenta_id: number;
  cuenta_destino_id: number | null;
  categoria_id: number | null;
  fecha: string;
  monto: number;
  descripcion: string | null;
}

export interface AccountSummary {
  id: number;
  name: string;
  type: string;
  active: boolean;
  openingBalance: number;
  income: number;
  expenses: number;
  transfersIn: number;
  transfersOut: number;
  closingBalance: number;
}

export interface CategorySummary {
  id: number | null;
  name: string;
  type: CategoryType;
  total: number;
  count: number;
}

/** `GET /finances/summary/:month/:year` */
export interface MonthlyFinanceSummary {
  month: number;
  year: number;
  accounts: AccountSummary[];
  categories: CategorySummary[];
  totals: {
    openingBalance: number;
    income: number;
    expenses: number;
    netFlow: number;
    closingBalance: number;
  };
}

/** Fecha local de hoy como YYYY-MM-DD (sin pasar por UTC) */
export const todayAsString = (): string => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

/** YYYY-MM-DD → DD-MM-YYYY para mostrar */
export const displayDate = (date: string | null | undefined): string =>
  date ? date.slice(0, 10).split('-').reverse().join('-') : '';
