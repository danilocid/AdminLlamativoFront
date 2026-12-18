/**
 * pdfmake no trae tipos propios y no se instala @types/pdfmake: se declara
 * solo lo que usa la app (createPdf y setFonts, ver shared/utils/fuentes-pdf.ts).
 */
declare module 'pdfmake/build/pdfmake' {
  interface PdfGenerado {
    open(): void;
    print(): void;
    download(nombre?: string): void;
    getBase64(callback: (base64: string) => void): void;
  }

  /** Archivos de una familia tipográfica (URL o nombre en el vfs) */
  interface ArchivosFuente {
    normal: string;
    bold: string;
    italics: string;
    bolditalics: string;
  }

  /**
   * Objeto del contenido de un documento (`{ text, style }`, `{ table }`,
   * `{ columns }`...). pdfmake acepta muchas formas: se deja abierto.
   */
  export interface NodoPdf {
    [propiedad: string]: unknown;
  }

  /** Contenido de un documento: texto, número, nodo o lista de contenidos */
  export type ContenidoPdf = string | number | NodoPdf | ContenidoPdf[];

  /** Fila de una tabla: una celda por columna */
  export type FilaPdf = ContenidoPdf[];

  /** Nodo de tabla que pdfmake pasa a las funciones del layout */
  export interface NodoTablaPdf {
    table: { body: FilaPdf[] };
  }

  export function createPdf(definicion: object): PdfGenerado;
  export function setFonts(fuentes: Record<string, ArchivosFuente>): void;
}
