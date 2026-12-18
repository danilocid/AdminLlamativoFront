import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import * as qz from 'qz-tray';
import { ApiService } from './ApiService';
import { ApiRequest } from '../constants';
import { sinAlertaGlobal } from '../interceptors/error.interceptor';
import { ApiResponse } from '../models';

export type EstadoQz = 'desconectado' | 'conectando' | 'conectado';

/** Datos de la impresora que informa QZ Tray (`qz.printers.details()`). */
export interface DetalleImpresora {
  name: string;
  driver?: string;
  density?: number;
  connection?: string;
  default?: boolean;
  [clave: string]: unknown;
}

/** Tamaño de página que se envía a la impresora, en milímetros. */
export interface TamanoPagina {
  ancho: number;
  alto: number;
}

/**
 * Conexión con QZ Tray (app de escritorio que imprime directo en las
 * impresoras locales, vía WebSocket en localhost).
 *
 * Seguridad: las solicitudes se firman en el backend (`GET /print/certificate`
 * y `POST /print/sign`), así QZ Tray permite "Recordar esta decisión" y deja
 * de pedir confirmación. QZ Tray debe confiar en el certificado (autofirmado:
 * `override.crt` en la carpeta de QZ Tray de cada PC). Si el backend no tiene
 * el certificado configurado, se sigue en modo anónimo (QZ pide confirmación).
 */
@Injectable({ providedIn: 'root' })
export class QzTrayService {
  /** Clave en localStorage con la impresora elegida para etiquetas */
  static readonly CLAVE_IMPRESORA = 'qz_impresora_etiquetas';
  /** Impresora de etiquetas preferida (se busca por nombre, sin mayúsculas) */
  static readonly IMPRESORA_PREFERIDA = 'XP-420B';

  private readonly estadoSubject = new BehaviorSubject<EstadoQz>(
    'desconectado',
  );
  readonly estado$ = this.estadoSubject.asObservable();

  private conexionEnCurso: Promise<boolean> | null = null;
  private seguridadConfigurada = false;
  /** `true` si se obtuvo el certificado: entonces hay que firmar. */
  private conCertificado = false;

  constructor(private readonly api: ApiService) {}

  get conectado(): boolean {
    return this.estadoSubject.value === 'conectado';
  }

  /**
   * Conecta con QZ Tray si no lo está. Devuelve `true` si quedó conectado.
   * Nunca lanza: si QZ no está instalado o abierto devuelve `false`.
   */
  conectar(): Promise<boolean> {
    if (qz.websocket.isActive()) {
      this.estadoSubject.next('conectado');
      return Promise.resolve(true);
    }
    if (this.conexionEnCurso) {
      return this.conexionEnCurso;
    }

    this.configurarSeguridad();
    this.estadoSubject.next('conectando');

    this.conexionEnCurso = qz.websocket
      .connect({ retries: 0, delay: 0 })
      .then(() => {
        this.estadoSubject.next('conectado');
        return true;
      })
      .catch((error: unknown) => {
        console.warn('QZ Tray no disponible:', error);
        this.estadoSubject.next('desconectado');
        return false;
      })
      .finally(() => {
        this.conexionEnCurso = null;
      });

    return this.conexionEnCurso;
  }

  /** Nombres de las impresoras instaladas en el equipo. */
  async listarImpresoras(): Promise<string[]> {
    const impresoras = await qz.printers.find();
    return Array.isArray(impresoras) ? impresoras : [impresoras];
  }

  /** Impresora predeterminada del sistema operativo. */
  impresoraPredeterminada(): Promise<string> {
    return qz.printers.getDefault();
  }

  /**
   * Detalle de una impresora (driver, densidad, conexión...).
   * QZ Tray no informa cuál papel está activo en el driver.
   */
  async detalleImpresora(nombre: string): Promise<DetalleImpresora | null> {
    try {
      const detalles = await qz.printers.details();
      const lista = (
        Array.isArray(detalles) ? detalles : [detalles]
      ) as DetalleImpresora[];
      return lista.find((d) => d.name === nombre) ?? null;
    } catch (error) {
      console.warn('No se pudo leer el detalle de la impresora:', error);
      return null;
    }
  }

  /**
   * Impresora a preseleccionar: la elegida antes en este navegador, si no la
   * Xprinter XP-420B, y si no está instalada la predeterminada del sistema.
   */
  async impresoraInicial(impresoras: string[]): Promise<string> {
    const guardada = this.impresoraGuardada();
    if (guardada && impresoras.includes(guardada)) {
      return guardada;
    }
    const preferida = impresoras.find((nombre) =>
      nombre
        .toUpperCase()
        .includes(QzTrayService.IMPRESORA_PREFERIDA.toUpperCase()),
    );
    return preferida ?? this.impresoraPredeterminada();
  }

  /** Impresora elegida antes (localStorage), o `null` si no hay. */
  impresoraGuardada(): string | null {
    return localStorage.getItem(QzTrayService.CLAVE_IMPRESORA);
  }

  guardarImpresora(nombre: string): void {
    localStorage.setItem(QzTrayService.CLAVE_IMPRESORA, nombre);
  }

  /**
   * Imprime un PDF (base64, sin el prefijo `data:`) con el tamaño de página
   * indicado. Se fuerza el tamaño para no depender del papel del driver.
   */
  async imprimirPdf(
    impresora: string,
    pdfBase64: string,
    tamano: TamanoPagina,
    nombreTrabajo: string,
  ): Promise<void> {
    const config = qz.configs.create(impresora, {
      size: { width: tamano.ancho, height: tamano.alto },
      units: 'mm',
      margins: 0,
      scaleContent: true,
      jobName: nombreTrabajo,
    });
    await qz.print(config, [
      { type: 'pixel', format: 'pdf', flavor: 'base64', data: pdfBase64 },
    ]);
  }

  private configurarSeguridad(): void {
    if (this.seguridadConfigurada) {
      return;
    }
    this.seguridadConfigurada = true;

    qz.security.setSignatureAlgorithm('SHA512');

    qz.security.setCertificatePromise((resolve) => {
      firstValueFrom(
        this.api.get<ApiResponse<{ certificate: string | null }>>(
          ApiRequest.qzCertificado,
          { context: sinAlertaGlobal() },
        ),
      )
        .then((resp) => {
          this.conCertificado = !!resp?.data?.certificate;
          resolve(resp?.data?.certificate ?? '');
        })
        .catch((error) => {
          // Sin certificado en el backend: modo anónimo (QZ pide confirmación)
          console.warn('QZ Tray sin certificado, modo anónimo:', error);
          this.conCertificado = false;
          resolve('');
        });
    });

    qz.security.setSignaturePromise((aFirmar) => (resolve, reject) => {
      if (!this.conCertificado) {
        resolve('');
        return;
      }
      firstValueFrom(
        this.api.post<ApiResponse<{ signature: string }>>(
          ApiRequest.qzFirmar,
          { request: aFirmar },
          { context: sinAlertaGlobal() },
        ),
      )
        .then((resp) => resolve(resp.data.signature))
        .catch((error) => reject(error));
    });

    qz.websocket.setClosedCallbacks(() => {
      this.estadoSubject.next('desconectado');
    });
  }
}
