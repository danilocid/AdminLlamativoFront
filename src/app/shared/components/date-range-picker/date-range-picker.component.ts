import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { NgbDate, NgbDatepicker, NgbDropdown } from '@ng-bootstrap/ng-bootstrap';
import {
  DATE_PERIODS,
  DatePeriod,
  DateRange,
  matchingPeriod,
  periodRange,
} from 'src/app/shared/utils/date-periods';

/** YYYY-MM-DD → NgbDate */
const toNgbDate = (value: string): NgbDate | null => {
  const [y, m, d] = (value ?? '').split('-').map(Number);
  return y && m && d ? new NgbDate(y, m, d) : null;
};

/** NgbDate → YYYY-MM-DD */
const fromNgbDate = (date: NgbDate): string =>
  `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;

/** YYYY-MM-DD → DD-MM-YYYY */
const display = (value: string): string => value.split('-').reverse().join('-');

/**
 * Selector de rango de fechas: atajos (hoy, últimos 7 días, este mes...) a la
 * izquierda y dos meses de calendario para elegir inicio y fin.
 *
 * Uso: `<app-date-range-picker [(range)]="rango" />`. Solo emite al aplicar.
 */
@Component({
  standalone: false,
  selector: 'app-date-range-picker',
  templateUrl: './date-range-picker.component.html',
  styleUrls: ['./date-range-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  // El menú se muestra en <body>, fuera del componente: los estilos no pueden ir encapsulados
  encapsulation: ViewEncapsulation.None,
})
export class DateRangePickerComponent {
  @Input() range: DateRange = periodRange('currentMonth');
  @Input() inputId = 'date-range';
  @Output() rangeChange = new EventEmitter<DateRange>();

  @ViewChild(NgbDropdown) dropdown?: NgbDropdown;
  @ViewChild(NgbDatepicker) datepicker?: NgbDatepicker;

  readonly periods = DATE_PERIODS;
  /** En pantallas angostas se muestra un solo mes */
  readonly displayMonths =
    typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 2;

  /** Selección en curso, antes de aplicar */
  fromDate: NgbDate | null = null;
  toDate: NgbDate | null = null;
  hoveredDate: NgbDate | null = null;

  get label(): string {
    const { from, to } = this.range ?? { from: '', to: '' };
    if (!from || !to) return 'Elegir fechas';
    const period = this.periods.find((p) => p.value === matchingPeriod(this.range));
    const dates = from === to ? display(from) : `${display(from)} al ${display(to)}`;
    return period ? `${period.label} · ${dates}` : dates;
  }

  /** Atajo que coincide con la selección en curso (para destacarlo) */
  get selectedPeriod(): DatePeriod | null {
    if (!this.fromDate) return null;
    const from = fromNgbDate(this.fromDate);
    const to = this.toDate ? fromNgbDate(this.toDate) : from;
    return matchingPeriod({ from, to });
  }

  onOpenChange(open: boolean): void {
    if (!open) return;
    // Al abrir se parte desde el rango aplicado y se muestra su mes de inicio
    this.fromDate = toNgbDate(this.range?.from);
    this.toDate = toNgbDate(this.range?.to);
    this.hoveredDate = null;
    if (this.fromDate) this.datepicker?.navigateTo(this.fromDate);
  }

  /** Primer clic: inicio; segundo clic: fin (si es anterior, reinicia) */
  onDateSelection(date: NgbDate): void {
    if (this.fromDate && !this.toDate && !date.before(this.fromDate)) {
      this.toDate = date;
    } else {
      this.fromDate = date;
      this.toDate = null;
    }
  }

  /** Los atajos se aplican de inmediato */
  choosePeriod(period: DatePeriod): void {
    this.emit(periodRange(period));
  }

  apply(): void {
    if (!this.fromDate) return;
    const from = fromNgbDate(this.fromDate);
    this.emit({ from, to: this.toDate ? fromNgbDate(this.toDate) : from });
  }

  cancel(): void {
    this.dropdown?.close();
  }

  isHovered(date: NgbDate): boolean {
    return (
      !!this.fromDate &&
      !this.toDate &&
      !!this.hoveredDate &&
      date.after(this.fromDate) &&
      date.before(this.hoveredDate)
    );
  }

  isInside(date: NgbDate): boolean {
    return (
      !!this.fromDate &&
      !!this.toDate &&
      date.after(this.fromDate) &&
      date.before(this.toDate)
    );
  }

  isEdge(date: NgbDate): boolean {
    return (
      date.equals(this.fromDate) ||
      date.equals(this.toDate) ||
      (!!this.fromDate && !this.toDate && date.equals(this.hoveredDate))
    );
  }

  private emit(range: DateRange): void {
    this.range = range;
    this.rangeChange.emit(range);
    this.dropdown?.close();
  }
}
