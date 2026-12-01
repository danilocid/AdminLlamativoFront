/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { EtiquetasPdfService, codigoDeBarrasSvg } from './etiquetas-pdf.service';
import * as pdfMake from 'pdfmake/build/pdfmake';

describe('EtiquetasPdfService', () => {
  let service: EtiquetasPdfService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EtiquetasPdfService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('codigoDeBarrasSvg', () => {
    it('genera un SVG vectorial con las barras y sin el número incrustado', () => {
      const svg = codigoDeBarrasSvg('50238', 48);

      expect(svg.startsWith('<svg')).toBeTrue();
      expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
      // Barras como rectángulos (vectores), no una imagen rasterizada
      expect((svg.match(/<rect/g) || []).length).toBeGreaterThan(10);
      expect(svg).not.toContain('<image');
      // El número va aparte como texto del PDF
      expect(svg).not.toContain('<text');
    });
  });

  it('generateLabelPdf: arma la hoja carta con logo, nombre, código SVG y número', async () => {
    const logoBase64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    spyOn(service, 'getBase64ImageFromURL').and.resolveTo(logoBase64);

    const createPdfSpy = spyOn(pdfMake, 'createPdf').and.returnValue({
      download: jasmine.createSpy('download'),
    } as any);

    await service.generateLabelPdf(
      1, // columna inicial
      1, // fila inicial
      4, // 4 etiquetas en la primera fila
      'Producto de prueba',
      '7801234567890',
    );

    expect(service.getBase64ImageFromURL).toHaveBeenCalled();
    expect(createPdfSpy).toHaveBeenCalledTimes(1);

    const doc = createPdfSpy.calls.mostRecent().args[0] as any;
    expect(doc.pageSize).toBe('LETTER');
    expect(doc.content[0].table.body.length).toBe(4);

    const firstRow = doc.content[0].table.body[0];
    expect(firstRow.length).toBe(4);
    for (const cell of firstRow) {
      expect(cell.stack[0].image).toBe(logoBase64);
      expect(cell.stack[1].text).toBe('Producto de prueba');
      expect(cell.stack[2].svg.startsWith('<svg')).toBeTrue();
      expect(cell.stack[3].text).toBe('7801234567890');
    }
  });

  it('generateSingleLabelPerPagePdf: una página de 6x4 cm por etiqueta, con código vectorial', async () => {
    const createPdfSpy = spyOn(pdfMake, 'createPdf').and.returnValue({
      download: jasmine.createSpy('download'),
    } as any);

    await service.generateSingleLabelPerPagePdf(
      'Polera Dogo Premium Azul Marino Talla M',
      '50238',
      3,
    );

    const doc = createPdfSpy.calls.mostRecent().args[0] as any;
    expect(doc.content.length).toBe(3);
    // Salto de página en todas menos la última
    expect(doc.content.map((p: any) => p.pageBreak)).toEqual([
      'after',
      'after',
      undefined,
    ]);

    const [nombre, codigo, numero] = doc.content[0].stack;
    expect(nombre.text).toBe('Polera Dogo Premium Azul Marino Talla M');
    expect(codigo.svg.startsWith('<svg')).toBeTrue();
    // Solo ancho: el alto se calcula para no deformar las barras
    expect(codigo.height).toBeUndefined();
    expect(numero.text).toBe('50238');
  });
});
