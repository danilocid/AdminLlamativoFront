import { matchingPeriod, periodRange, toDateString } from './date-periods';

describe('date-periods', () => {
  // 5 de marzo de 2028 (año bisiesto)
  const today = new Date(2028, 2, 5);

  it('formatea la fecha local como YYYY-MM-DD', () => {
    expect(toDateString(new Date(2027, 0, 9))).toBe('2027-01-09');
  });

  it('hoy y ayer son un solo día', () => {
    expect(periodRange('today', today)).toEqual({
      from: '2028-03-05',
      to: '2028-03-05',
    });
    expect(periodRange('yesterday', new Date(2028, 2, 1))).toEqual({
      from: '2028-02-29',
      to: '2028-02-29',
    });
  });

  it('últimos 7 y 30 días incluyen hoy y cruzan el cambio de mes', () => {
    expect(periodRange('last7Days', today)).toEqual({
      from: '2028-02-28',
      to: '2028-03-05',
    });
    expect(periodRange('last30Days', today)).toEqual({
      from: '2028-02-05',
      to: '2028-03-05',
    });
  });

  it('este mes y el mes pasado cubren el mes completo', () => {
    expect(periodRange('currentMonth', today)).toEqual({
      from: '2028-03-01',
      to: '2028-03-31',
    });
    expect(periodRange('previousMonth', today)).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
  });

  it('en enero, el mes pasado es diciembre del año anterior', () => {
    expect(periodRange('previousMonth', new Date(2027, 0, 15))).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });

  it('reconoce el atajo de un rango, o ninguno si es personalizado', () => {
    expect(
      matchingPeriod({ from: '2028-03-01', to: '2028-03-31' }, today),
    ).toBe('currentMonth');
    expect(
      matchingPeriod({ from: '2028-03-02', to: '2028-03-04' }, today),
    ).toBeNull();
  });
});
