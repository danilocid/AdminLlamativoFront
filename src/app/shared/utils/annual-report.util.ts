import { AnnualReport, AnnualReportYear } from '../models/annualReport.model';

export type AnnualValueFormat = 'money' | 'number' | 'percent';

/** Valor de una fila en un año, ya formateado */
export interface AnnualCell {
  text: string;
  /** Cantidad de documentos o movimientos, en las secciones que la muestran */
  count: string;
  /** Variación del año actual respecto de este año (null: no hay o no aplica) */
  variation: number | null;
}

export interface AnnualRow {
  label: string;
  /** Una celda por año, del actual hacia atrás */
  cells: AnnualCell[];
  bold: boolean;
}

/** Tabla de resumen: la usan tanto la pantalla como el PDF */
export interface AnnualSection {
  title: string;
  years: number[];
  showCounts: boolean;
  rows: AnnualRow[];
}

/** El reporte anual solo se ofrece en enero, para revisar el año que cerró */
export const isAnnualReportAvailable = (today = new Date()): boolean =>
  today.getMonth() === 0;

const EMPTY = '—';

const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
});
const integer = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

const formatValue = (
  value: number | null,
  format: AnnualValueFormat,
): string => {
  if (value === null) return EMPTY;
  if (format === 'money') return money.format(value);
  if (format === 'percent') return `${value.toFixed(1)}%`;
  return integer.format(value);
};

/**
 * Variación en % del año actual respecto de uno anterior. Sin base de
 * comparación (cero o sin datos) no hay variación. Se divide por el valor
 * absoluto: pasar de una pérdida a una ganancia es una subida.
 */
export const annualVariation = (
  current: number | null,
  previous: number | null,
): number | null =>
  current === null || !previous
    ? null
    : Number((((current - previous) / Math.abs(previous)) * 100).toFixed(2));

const row = (
  label: string,
  values: (number | null)[],
  format: AnnualValueFormat,
  options: { counts?: (number | null)[]; bold?: boolean } = {},
): AnnualRow => ({
  label,
  bold: options.bold ?? false,
  cells: values.map((value, i) => ({
    text: formatValue(value, format),
    count: options.counts
      ? formatValue(options.counts[i], 'number')
      : '',
    // Un margen ya es un porcentaje: su variación relativa confunde
    variation:
      i === 0 || format === 'percent'
        ? null
        : annualVariation(values[0], value),
  })),
});

/** Elementos distintos de todos los años, en orden de aparición */
const uniqueBy = <T>(items: T[], key: (item: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const isNew = !seen.has(key(item));
    seen.add(key(item));
    return isNew;
  });
};

/** Tablas de resumen del reporte anual (sin detalle de documentos) */
export function buildAnnualSections(report: AnnualReport): AnnualSection[] {
  const { years } = report;
  const pick = (value: (y: AnnualReportYear) => number) => years.map(value);
  const section = (
    title: string,
    rows: AnnualRow[],
    showCounts = false,
  ): AnnualSection => ({
    title,
    years: years.map((y) => y.year),
    showCounts,
    rows,
  });

  const sections = [
    section('Resumen financiero', [
      row('Documentos', pick((y) => y.sales.count), 'number'),
      row('Ventas', pick((y) => y.sales.total), 'money'),
      row('Costo', pick((y) => y.sales.cost), 'money'),
      row('Costo Extra', pick((y) => y.sales.extraCosts), 'money'),
      row('Ganancia Neta', pick((y) => y.sales.netProfit), 'money', {
        bold: true,
      }),
      row('Margen (%)', pick((y) => y.sales.margin), 'percent'),
      row('Ticket Promedio', pick((y) => y.sales.averageTicket), 'money'),
      row('Ganancia', pick((y) => y.sales.profit), 'money', { bold: true }),
    ]),
  ];

  const documents = uniqueBy(
    years.flatMap((y) => y.documents),
    (d) => String(d.id),
  );
  if (documents.length > 0) {
    const find = (y: AnnualReportYear, id: number) =>
      y.documents.find((d) => d.id === id);
    sections.push(
      section(
        'Documentos emitidos',
        [
          ...documents.map(({ id, name }) =>
            row(name, pick((y) => find(y, id)?.total ?? 0), 'money', {
              counts: pick((y) => find(y, id)?.count ?? 0),
            }),
          ),
          row('Total', pick((y) => y.sales.total), 'money', {
            counts: pick((y) => y.sales.count),
            bold: true,
          }),
        ],
        true,
      ),
    );
  }

  if (years.some((y) => y.purchases.count > 0)) {
    sections.push(
      section('Documentos recibidos', [
        row('Cantidad', pick((y) => y.purchases.count), 'number'),
        row('Monto', pick((y) => y.purchases.total), 'money'),
        row('Costo', pick((y) => y.purchases.cost), 'money', { bold: true }),
      ]),
    );
  }

  if (years.some((y) => y.receptions.count > 0)) {
    sections.push(
      section('Recepciones', [
        row('Cantidad', pick((y) => y.receptions.count), 'number'),
        row('Unidades', pick((y) => y.receptions.units), 'number'),
        row('Costo Neto', pick((y) => y.receptions.netCost), 'money'),
        row('Costo Total', pick((y) => y.receptions.totalCost), 'money', {
          bold: true,
        }),
      ]),
    );
  }

  if (years.some((y) => y.adjustments.count > 0)) {
    sections.push(
      section('Ajustes de inventario', [
        row('Cantidad', pick((y) => y.adjustments.count), 'number'),
        row('Ingresos (u.)', pick((y) => y.adjustments.unitsIn), 'number'),
        row('Egresos (u.)', pick((y) => y.adjustments.unitsOut), 'number'),
        row('Costo Total', pick((y) => y.adjustments.totalCost), 'money', {
          bold: true,
        }),
      ]),
    );
  }

  return [...sections, ...buildFinanceSections(years, section)];
}

function buildFinanceSections(
  years: AnnualReportYear[],
  section: (
    title: string,
    rows: AnnualRow[],
    showCounts?: boolean,
  ) => AnnualSection,
): AnnualSection[] {
  type Finances = NonNullable<AnnualReportYear['finances']>;
  const accounts = uniqueBy(
    years.flatMap((y) => y.finances?.accounts ?? []),
    (a) => String(a.id),
  );
  if (accounts.length === 0) return [];

  // Antes de abrir la primera cuenta no hay saldos: se muestra vacío, no $0
  const pick = (value: (f: Finances) => number | null) =>
    years.map((y) => (y.finances?.accounts.length ? value(y.finances) : null));

  const sections = [
    section('Finanzas', [
      row('Saldo inicial', pick((f) => f.totals.openingBalance), 'money'),
      row('Ingresos', pick((f) => f.totals.income), 'money'),
      row('Egresos', pick((f) => f.totals.expenses), 'money'),
      row('Flujo neto', pick((f) => f.totals.netFlow), 'money', {
        bold: true,
      }),
      ...accounts.map(({ id, name }) =>
        row(
          `Saldo final ${name}`,
          pick((f) => f.accounts.find((a) => a.id === id)?.closingBalance ?? null),
          'money',
        ),
      ),
      row('Saldo final total', pick((f) => f.totals.closingBalance), 'money', {
        bold: true,
      }),
    ]),
  ];

  const categories = uniqueBy(
    years.flatMap((y) => y.finances?.categories ?? []),
    (c) => `${c.type}-${c.id}`,
  ).sort((a, b) => b.type.localeCompare(a.type));
  if (categories.length > 0) {
    const find = (f: Finances, c: (typeof categories)[0]) =>
      f.categories.find((x) => x.id === c.id && x.type === c.type);
    sections.push(
      section(
        'Finanzas por categoría',
        [
          ...categories.map((c) =>
            row(
              `${c.name} (${c.type})`,
              pick((f) => find(f, c)?.total ?? 0),
              'money',
              { counts: pick((f) => find(f, c)?.count ?? 0) },
            ),
          ),
          row('Flujo neto', pick((f) => f.totals.netFlow), 'money', {
            counts: pick((f) =>
              f.categories.reduce((total, c) => total + c.count, 0),
            ),
            bold: true,
          }),
        ],
        true,
      ),
    );
  }
  return sections;
}
