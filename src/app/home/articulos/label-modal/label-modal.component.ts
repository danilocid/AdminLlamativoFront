import {
  Component,
  Input,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import {
  DetalleImpresora,
  EstadoQz,
  QzTrayService,
} from 'src/app/shared/services/qz-tray.service';
import { AlertService } from 'src/app/shared/services/alert.service';
import {
  ETIQUETA_MM,
  EtiquetasPdfService,
} from '../verArticulos/etiquetas-pdf.service';
import { Product } from 'src/app/shared/models';

/** Lo que necesita el modal de un producto para imprimir su etiqueta */
export type ProductoEtiqueta = Pick<Product, 'descripcion' | 'cod_barras'>;

/** Máximo de etiquetas por impresión (una por página) */
const MAX_ETIQUETAS = 100;

/** Abre el modal de etiquetas para un producto (listado y detalle). */
export function abrirModalEtiquetas(
  modalService: NgbModal,
  producto: ProductoEtiqueta,
) {
  const modalRef = modalService.open(LabelModalComponent, {
    centered: true,
    backdrop: false,
    keyboard: false,
    size: 'md',
    windowClass: 'custom-modal-window no-animation',
  });
  modalRef.componentInstance.producto = producto;
  // Al cancelar se rechaza la promesa: no hay nada que hacer
  modalRef.result.catch(() => undefined);
  return modalRef;
}

/**
 * Modal de impresión de etiquetas de un producto.
 *
 * Si QZ Tray está conectado imprime directo en la impresora elegida;
 * si no, descarga el PDF de las etiquetas.
 */
@Component({
  standalone: false,
  selector: 'app-label-modal',
  templateUrl: './label-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./label-modal.component.scss'],
})
export class LabelModalComponent implements OnInit, OnDestroy {
  @Input() producto: ProductoEtiqueta | null = null;

  readonly maxEtiquetas = MAX_ETIQUETAS;
  readonly tamanoEtiqueta = ETIQUETA_MM;

  labelForm: FormGroup;
  estadoQz: EstadoQz = 'desconectado';
  impresoras: string[] = [];
  impresora: string | null = null;
  detalle: DetalleImpresora | null = null;
  procesando = false;

  private sub?: Subscription;

  constructor(
    private fb: FormBuilder,
    public activeModal: NgbActiveModal,
    private qzSV: QzTrayService,
    private etiquetasSV: EtiquetasPdfService,
    private alertSV: AlertService,
  ) {
    this.labelForm = this.fb.group({
      quantity: [
        1,
        [
          Validators.required,
          Validators.min(1),
          Validators.max(MAX_ETIQUETAS),
        ],
      ],
    });
  }

  ngOnInit(): void {
    this.sub = this.qzSV.estado$.subscribe((estado) => {
      const antes = this.estadoQz;
      this.estadoQz = estado;
      if (estado === 'desconectado' && antes === 'conectado') {
        this.impresoras = [];
        this.detalle = null;
      }
    });
    this.conectarQz();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get tieneCodigo(): boolean {
    return !!this.producto?.cod_barras;
  }

  get puedeImprimirQz(): boolean {
    return this.estadoQz === 'conectado' && !!this.impresora;
  }

  /** Conecta (o reintenta) con QZ Tray y carga las impresoras. */
  async conectarQz(): Promise<void> {
    const ok = await this.qzSV.conectar();
    if (!ok) {
      return;
    }
    try {
      this.impresoras = await this.qzSV.listarImpresoras();
      this.impresora = await this.qzSV.impresoraInicial(this.impresoras);
      await this.cargarDetalle();
    } catch (error) {
      console.warn('No se pudieron leer las impresoras:', error);
    }
  }

  async cambiarImpresora(nombre: string): Promise<void> {
    this.impresora = nombre;
    this.qzSV.guardarImpresora(nombre);
    await this.cargarDetalle();
  }

  async imprimir(): Promise<void> {
    if (
      !this.producto ||
      this.labelForm.invalid ||
      !this.tieneCodigo ||
      this.procesando
    ) {
      return;
    }
    const cantidad: number = this.labelForm.value.quantity;
    const nombre: string = this.producto.descripcion;
    const codigo: string = this.producto.cod_barras;

    this.procesando = true;
    try {
      if (this.puedeImprimirQz) {
        const pdf = await this.etiquetasSV.singleLabelPdfBase64(
          nombre,
          codigo,
          cantidad,
        );
        await this.qzSV.imprimirPdf(
          this.impresora!,
          pdf,
          this.tamanoEtiqueta,
          `Etiquetas ${codigo}`,
        );
        this.alertSV.alertBasic(
          'Etiquetas enviadas',
          `Se enviaron ${cantidad} etiqueta(s) a ${this.impresora}`,
          'success',
        );
      } else {
        await this.etiquetasSV.generateSingleLabelPerPagePdf(
          nombre,
          codigo,
          cantidad,
        );
        this.alertSV.alertBasic(
          'Etiquetas generadas',
          `QZ Tray no está disponible: se descargó un PDF con ${cantidad} etiqueta(s)`,
          'info',
        );
      }
      this.activeModal.close({ quantity: cantidad });
    } catch (error: unknown) {
      console.error('Error al imprimir etiquetas:', error);
      this.alertSV.alertBasic(
        'Error al imprimir etiquetas',
        (error instanceof Error ? error.message : String(error)) ||
          'Error desconocido',
        'error',
      );
    } finally {
      this.procesando = false;
    }
  }

  cancel(): void {
    this.activeModal.dismiss();
  }

  private async cargarDetalle(): Promise<void> {
    this.detalle = this.impresora
      ? await this.qzSV.detalleImpresora(this.impresora)
      : null;
  }
}
