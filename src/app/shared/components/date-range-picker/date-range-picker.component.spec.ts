import { NgbDate } from '@ng-bootstrap/ng-bootstrap';
import { DateRange, periodRange } from 'src/app/shared/utils/date-periods';
import { DateRangePickerComponent } from './date-range-picker.component';

describe('DateRangePickerComponent', () => {
  let picker: DateRangePickerComponent;
  let emitted: DateRange[];

  beforeEach(() => {
    picker = new DateRangePickerComponent();
    emitted = [];
    picker.rangeChange.subscribe((r) => emitted.push(r));
  });

  it('muestra el atajo y las fechas del rango', () => {
    const { from, to } = periodRange('currentMonth');
    const dates = `${from.split('-').reverse().join('-')} al ${to.split('-').reverse().join('-')}`;
    expect(picker.label).toBe(`Este mes · ${dates}`);

    picker.range = { from: '2026-12-03', to: '2026-12-09' };
    expect(picker.label).toBe('03-12-2026 al 09-12-2026');
  });

  it('elige inicio y fin con dos clics y aplica el rango', () => {
    picker.onDateSelection(new NgbDate(2026, 12, 14));
    picker.onDateSelection(new NgbDate(2026, 12, 20));
    expect(picker.isInside(new NgbDate(2026, 12, 17))).toBeTrue();

    picker.apply();
    expect(emitted).toEqual([{ from: '2026-12-14', to: '2026-12-20' }]);
  });

  it('si el segundo clic es anterior al inicio, vuelve a empezar', () => {
    picker.onDateSelection(new NgbDate(2026, 12, 14));
    picker.onDateSelection(new NgbDate(2026, 12, 10));
    expect(picker.fromDate?.day).toBe(10);
    expect(picker.toDate).toBeNull();
  });

  it('con un solo día elegido, aplica ese día', () => {
    picker.onDateSelection(new NgbDate(2026, 12, 5));
    picker.apply();
    expect(emitted).toEqual([{ from: '2026-12-05', to: '2026-12-05' }]);
  });

  it('un atajo se aplica de inmediato', () => {
    picker.choosePeriod('last7Days');
    expect(emitted).toEqual([periodRange('last7Days')]);
  });
});
