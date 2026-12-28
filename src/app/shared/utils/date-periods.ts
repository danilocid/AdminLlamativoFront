/** Atajos para elegir un rango de fechas */
export type DatePeriod =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'last30Days'
  | 'currentMonth'
  | 'previousMonth';

export const DATE_PERIODS: { value: DatePeriod; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'last7Days', label: 'Últimos 7 días' },
  { value: 'last30Days', label: 'Últimos 30 días' },
  { value: 'currentMonth', label: 'Este mes' },
  { value: 'previousMonth', label: 'Mes pasado' },
];

export interface DateRange {
  /** YYYY-MM-DD */
  from: string;
  /** YYYY-MM-DD */
  to: string;
}

/** Fecha local como YYYY-MM-DD (sin pasar por UTC) */
export const toDateString = (date: Date): string => {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
};

/**
 * Rango de fechas de un atajo, contado desde `today`.
 * "Últimos 7 días" incluye hoy (hoy y los 6 días anteriores).
 */
export function periodRange(
  period: DatePeriod,
  today: Date = new Date(),
): DateRange {
  const y = today.getFullYear();
  const m = today.getMonth();
  const d = today.getDate();
  const day = (offset: number) => toDateString(new Date(y, m, d + offset));

  switch (period) {
    case 'today':
      return { from: day(0), to: day(0) };
    case 'yesterday':
      return { from: day(-1), to: day(-1) };
    case 'last7Days':
      return { from: day(-6), to: day(0) };
    case 'last30Days':
      return { from: day(-29), to: day(0) };
    case 'currentMonth':
      return {
        from: toDateString(new Date(y, m, 1)),
        to: toDateString(new Date(y, m + 1, 0)),
      };
    case 'previousMonth':
      return {
        from: toDateString(new Date(y, m - 1, 1)),
        to: toDateString(new Date(y, m, 0)),
      };
  }
}

/** Atajo que corresponde exactamente al rango, si hay alguno */
export function matchingPeriod(
  range: DateRange,
  today: Date = new Date(),
): DatePeriod | null {
  const match = DATE_PERIODS.find(({ value }) => {
    const r = periodRange(value, today);
    return r.from === range.from && r.to === range.to;
  });
  return match?.value ?? null;
}
