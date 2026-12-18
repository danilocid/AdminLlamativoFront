import { Injectable } from '@angular/core';
import * as pdfMake from 'pdfmake/build/pdfmake';
import { configurarFuentesPdf } from 'src/app/shared/utils/fuentes-pdf';
import JsBarcode from 'jsbarcode';
import type { NodoPdf } from 'pdfmake/build/pdfmake';

/**
 * Código de barras CODE128 como SVG (vectorial).
 *
 * pdfmake lo dibuja como vectores, así las barras quedan nítidas a cualquier
 * resolución de impresora. Antes se generaba un PNG desde un canvas de baja
 * resolución que pdfmake estiraba, y al imprimir los bordes salían borrosos.
 * El número va aparte, como texto del PDF (`displayValue: false`).
 */
export function codigoDeBarrasSvg(texto: string, altoBarras: number): string {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(svg, texto, {
    format: 'CODE128',
    height: altoBarras,
    width: 2,
    margin: 0,
    displayValue: false,
  });
  return new XMLSerializer().serializeToString(svg);
}

/** Tamaño de la etiqueta individual (una por página), en milímetros. */
export const ETIQUETA_MM = { ancho: 60, alto: 40 };

const MM_A_PUNTOS = 2.83465;

@Injectable({
  providedIn: 'root',
})
export class EtiquetasPdfService {
  getBase64ImageFromURL(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = function () {
        const reader = new FileReader();
        reader.onloadend = function () {
          resolve(reader.result as string);
        };
        reader.readAsDataURL(xhr.response);
      };
      xhr.onerror = function () {
        reject(new Error('Failed to load image'));
      };
      xhr.open('GET', url);
      xhr.responseType = 'blob';
      xhr.send();
    });
  }

  async generateLabelPdf(
    startColumn: number,
    startRow: number,
    quantity: number,
    productName: string,
    barcodeText: string
  ) {
    const labelWidth = 50 * 2.83465; // 53 mm to points
    const labelHeight = 68.2 * 2.83465; // 70 mm to points

    const labels = Array(16).fill({ text: '', barcode: '' }); // Inicializa todas las etiquetas vacías
    let currentColumn = startColumn - 1;
    let currentRow = startRow - 1;
    // Obtener la imagen en base64
    const logoBase64 = await this.getBase64ImageFromURL(
      'assets/img/logo_sin_fondo.png'
    );
    for (let i = 0; i < quantity; i++) {
      if (currentColumn >= 4) {
        currentColumn = 0;
        currentRow++;
      }
      if (currentRow >= 4) {
        break; // Salimos si excede el número de etiquetas en la página
      }
      const barcodeImage = codigoDeBarrasSvg(barcodeText, 90);

      labels[currentRow * 4 + currentColumn] = {
        text: productName,
        barcode: barcodeImage,
      };

      currentColumn++;
    }
    // add a image to the pdf, the image is in .png format, the path is relative to the assets directory /assets/images/logo_sin_fondo.png

    const body = [];
    for (let r = 0; r < 4; r++) {
      const row = [];
      for (let c = 0; c < 4; c++) {
        const label = labels[r * 4 + c];
        if (label.text !== '' && label.barcode !== '') {
          row.push({
            stack: [
              {
                image: logoBase64,
                width: 150,
                alignment: 'center',
                margin: [0, 5, 0, 0], // Ajustar el margen según sea necesario
              },
              {
                text: label.text,
                alignment: 'center',
                margin: [0, 0, 0, 5], // Ajustar el margen según sea necesario
              },
              {
                svg: label.barcode,
                width: labelWidth - 20,
                alignment: 'center',
              },
              {
                text: barcodeText,
                alignment: 'center',
                fontSize: 12,
                margin: [0, 2, 0, 0],
              },
            ],
            width: labelWidth,
            height: labelHeight,
          });
        } else {
          row.push({
            text: '',
            width: labelWidth,
            height: labelHeight,
          });
        }
      }
      body.push(row);
    }

    const docDefinition = {
      pageSize: 'LETTER',
      pageMargins: [5.6693, 0, 5.6693, 0], // Ajustar los márgenes según sea necesario
      content: [
        {
          table: {
            widths: Array(4).fill(labelWidth),
            heights: Array(4).fill(labelHeight),
            body: body,
            border: [false, false, false, false],
          },
          layout: {
            hLineWidth: function () {
              return 0;
            },
            vLineWidth: function () {
              return 0;
            },
          },
        },
      ],
    };
    configurarFuentesPdf();
    pdfMake.createPdf(docDefinition).download('etiquetas.pdf');
  }

  /**
   * Descarga un PDF donde cada etiqueta es una página de 6x4 cm,
   * mostrando solo el nombre del producto y el código de barras.
   * @param productName Nombre del producto a mostrar en la etiqueta
   * @param barcodeText Código a mostrar en el código de barras
   * @param quantity Número de etiquetas/páginas a generar
   */
  async generateSingleLabelPerPagePdf(
    productName: string,
    barcodeText: string,
    quantity: number
  ) {
    configurarFuentesPdf();
    pdfMake
      .createPdf(this.singleLabelDoc(productName, barcodeText, quantity))
      .download('etiquetas.pdf');
  }

  /**
   * El mismo PDF de etiquetas de 6x4 cm, en base64 (sin prefijo `data:`),
   * para enviarlo a la impresora con QZ Tray.
   */
  singleLabelPdfBase64(
    productName: string,
    barcodeText: string,
    quantity: number
  ): Promise<string> {
    configurarFuentesPdf();
    return new Promise((resolve) =>
      pdfMake
        .createPdf(this.singleLabelDoc(productName, barcodeText, quantity))
        .getBase64((data: string) => resolve(data))
    );
  }

  private singleLabelDoc(
    productName: string,
    barcodeText: string,
    quantity: number
  ): NodoPdf {
    const labelWidth = ETIQUETA_MM.ancho * MM_A_PUNTOS;
    const labelHeight = ETIQUETA_MM.alto * MM_A_PUNTOS;

    const pages = [];

    // Mismo código en todas las etiquetas: se genera una sola vez
    const barcodeSvg = codigoDeBarrasSvg(barcodeText, 48);

    for (let i = 0; i < quantity; i++) {
      pages.push({
        width: labelWidth,
        height: labelHeight,
        margin: [0, 0, 0, 0],
        stack: [
          {
            text: productName,
            alignment: 'center',
            fontSize: 12,
            margin: [2, 8, 2, 8],
          },
          {
            // Vectorial: nítido al imprimir. Solo se fija el ancho para no deformarlo
            svg: barcodeSvg,
            width: labelWidth - 20,
            alignment: 'center',
          },
          {
            text: barcodeText,
            alignment: 'center',
            fontSize: 12,
            margin: [0, 2, 0, 0],
          },
        ],
        // Agrega salto de página excepto en la última etiqueta
        pageBreak: i < quantity - 1 ? 'after' : undefined,
      });
    }

    return {
      pageSize: { width: labelWidth, height: labelHeight },
      pageMargins: [0, 0, 0, 0],
      content: pages,
      defaultStyle: {
        font: 'Roboto',
      },
    };
  }
}
