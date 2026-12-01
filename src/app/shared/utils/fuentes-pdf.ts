import * as pdfMake from 'pdfmake/build/pdfmake';

/** Carpeta (dentro de `src/assets`) con las fuentes Roboto que usa pdfmake */
const CARPETA_FUENTES = 'assets/fonts/roboto/';

/** URL absoluta de una fuente, resuelta contra el `<base href>` de la app */
const urlFuente = (archivo: string): string =>
  new URL(CARPETA_FUENTES + archivo, document.baseURI).href;

/**
 * Registra en pdfmake la familia Roboto (la fuente por defecto de pdfmake)
 * servida desde el propio hosting.
 *
 * Los .ttf salen de `pdfmake/build/vfs_fonts.js` de la versión instalada,
 * así no hay que descargarlos de un CDN externo ni meter los ~850 KB del vfs
 * en el bundle: pdfmake los descarga solo al generar un PDF.
 */
export function configurarFuentesPdf(): void {
  pdfMake.setFonts({
    Roboto: {
      normal: urlFuente('Roboto-Regular.ttf'),
      bold: urlFuente('Roboto-Medium.ttf'),
      italics: urlFuente('Roboto-Italic.ttf'),
      bolditalics: urlFuente('Roboto-MediumItalic.ttf'),
    },
  });
}
