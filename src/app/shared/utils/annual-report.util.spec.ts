/// <reference types="jasmine" />
import { AnnualReport, AnnualReportYear } from '../models/annualReport.model';
import { annualVariation, buildAnnualSections } from './annual-report.util';

const annualYear = (
  year: number,
  total: number,
  documents: AnnualReportYear['documents'] = [],
): AnnualReportYear => ({
  year,
  sales: {
    count: 2,
    total,
    cost: 0,
    extraCosts: 0,
    profit: 0,
    netProfit: 0,
    margin: 17.64,
    averageTicket: 0,
  },
  taxesPaid: null,
  documents,
  purchases: { count: 0, total: 0, cost: 0 },
  receptions: { count: 0, units: 0, netCost: 0, totalCost: 0 },
  adjustments: { count: 0, unitsIn: 0, unitsOut: 0, totalCost: 0 },
  finances: null,
});

describe('annual-report.util', () => {
  const report: AnnualReport = {
    year: 2026,
    years: [
      annualYear(2026, 1500, [{ id: 39, name: 'Boleta', count: 2, total: 1500 }]),
      annualYear(2025, 1000, [{ id: 33, name: 'Factura', count: 1, total: 1000 }]),
      annualYear(2024, 0),
    ],
  };

  it('compara el año actual con cada uno de los anteriores', () => {
    const sales = buildAnnualSections(report)[0].rows[1];

    expect(sales.label).toBe('Ventas');
    // Sin ventas en 2024 no hay base para comparar
    expect(sales.cells.map((c) => c.variation)).toEqual([null, 50, null]);
  });

  it('reúne los tipos de documento de todos los años y omite lo vacío', () => {
    const sections = buildAnnualSections(report);

    expect(sections.map((s) => s.title)).toEqual([
      'Resumen financiero',
      'Documentos emitidos',
    ]);
    expect(sections[1].rows.map((r) => r.label)).toEqual([
      'Boleta',
      'Factura',
      'Total',
    ]);
    expect(sections[1].rows[1].cells.map((c) => c.count)).toEqual(['0', '1', '0']);
  });

  it('muestra vacío, no cero, el año sin cuentas', () => {
    const account = {
      id: 1, name: 'Banco', type: 'banco', active: true, openingBalance: 10,
      income: 5, expenses: 0, transfersIn: 0, transfersOut: 0, closingBalance: 15,
    };
    const totals = { openingBalance: 10, income: 5, expenses: 0, netFlow: 5, closingBalance: 15 };
    const none = { openingBalance: 0, income: 0, expenses: 0, netFlow: 0, closingBalance: 0 };
    const [current, previous, oldest] = report.years;
    const finance = buildAnnualSections({
      year: 2026,
      years: [
        { ...current, finances: { accounts: [account], categories: [], totals } },
        { ...previous, finances: { accounts: [], categories: [], totals: none } },
        oldest,
      ],
    }).find((s) => s.title === 'Finanzas');

    const cells = finance?.rows[finance.rows.length - 1].cells ?? [];
    expect(cells[0].text).toContain('15');
    expect(cells.slice(1).map((c) => c.text)).toEqual(['—', '—']);
  });

  it('muestra los impuestos pagados, y vacío el año sin datos', () => {
    const [current, previous, oldest] = report.years;
    const taxes = buildAnnualSections({
      year: 2026,
      years: [{ ...current, taxesPaid: 300 }, { ...previous, taxesPaid: 200 }, oldest],
    })[0].rows.find((r) => r.label === 'Impuestos Pagados');

    expect(taxes?.cells.map((c) => c.variation)).toEqual([null, 50, null]);
    expect(taxes?.cells[2].text).toBe('—');
  });

  it('una pérdida que pasa a ganancia es una variación positiva', () => {
    expect(annualVariation(50, -100)).toBe(150);
  });
});
