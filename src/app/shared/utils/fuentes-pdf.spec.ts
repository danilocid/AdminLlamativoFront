/// <reference types="jasmine" />
import * as pdfMake from 'pdfmake/build/pdfmake';
import { configurarFuentesPdf } from './fuentes-pdf';

describe('configurarFuentesPdf', () => {
  it('registra Roboto desde assets propios (sin CDN externo)', () => {
    const setFonts = spyOn(pdfMake, 'setFonts');

    configurarFuentesPdf();

    const fuentes = setFonts.calls.mostRecent().args[0] as Record<
      string,
      Record<string, string>
    >;
    const urls = Object.values(fuentes['Roboto']);

    expect(urls.length).toBe(4);
    for (const url of urls) {
      expect(url.startsWith(document.baseURI)).toBeTrue();
      expect(url).toContain('assets/fonts/roboto/');
    }
  });
});
