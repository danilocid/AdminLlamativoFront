import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import {
  esRespuestaDeError,
  mensajeDeError,
} from 'src/app/shared/models/api-response.model';
import { ApiResponse, Purchase, PurchaseType } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-editar-compra',
  templateUrl: './editarCompra.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./editarCompra.component.css'],
})
export class EditarCompraComponent implements OnInit, OnChanges {
  @Input() show = false;
  @Output() cerrado = new EventEmitter<boolean>();
  @Input() compra: Purchase | null = null;
  tipoDocumento = '';
  proveedor = '';
  numeroDocumento: number | string = '';
  compraForm!: FormGroup;
  tiposCompra: PurchaseType[] = [];
  today = new Date();

  constructor(
    readonly fb: FormBuilder,
    readonly apiService: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly as: AlertService
  ) {}

  ngOnInit() {
    //console.log(this.compra);
    this.spinner.show();
    this.compraForm = this.fb.group({
      tipo: [0],
      monto_total: [22990, [Validators.required, Validators.min(1)]],
      costo_total: ['', [Validators.required, Validators.min(0)]],
      observaciones: ['', [Validators.required, Validators.minLength(3)]],
    });
    //this.getTipoCompra();
  }

  ngOnChanges() {
    if (this.compra) {
      this.spinner.show();
      this.getTipoCompra();
      this.compraForm.patchValue({
        tipo: this.compra.tipo_compra.id,
        monto_total:
          this.compra.monto_imp_documento + this.compra.monto_neto_documento,
        costo_total:
          this.compra.costo_imp_documento + this.compra.costo_neto_documento,
        observaciones: this.compra.observaciones,
      });
      this.proveedor = this.compra.proveedor.nombre;
      this.tipoDocumento = this.compra.tipo_documento.tipo;
      this.numeroDocumento = this.compra.documento;
    }
  }
  getTipoCompra() {
    this.apiService
      .get<ApiResponse<PurchaseType[]>>(ApiRequest.getComprasTipo)
      .subscribe((res) => {
        this.tiposCompra = res.data;
        this.spinner.hide();
      });
  }

  /**
   * Cierra el modal y avisa a la pantalla que lo abrió. `guardado` indica si
   * hubo cambios: solo entonces se recarga el listado (antes se recargaba la
   * página completa).
   */
  cerrarModal(guardado = false) {
    this.show = false;
    this.cerrado.emit(guardado);
  }

  printSummary() {
    this.today = new Date();
    const printContent = document.getElementById('resumen-compra-print');
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=800,height=600');

    if (printWindow) {
      printWindow.document.write(`
        <html>
        <head>
          <title>Resumen de Compra - ${this.compra?.id}</title>
          <style>
            /* Márgenes fijos: el resumen siempre cabe en una sola página
               (A4 y Carta con márgenes por defecto o personalizados) */
            @page { margin: 10mm; }
            /* Altura fija en mm con box-sizing: border-box. Antes usaba
               height: 100vh + padding 20px (content-box): el padding se
               sumaba fuera de la página y generaba una segunda página. */
            body { font-family: Arial, sans-serif; padding: 20px; height: 240mm; margin: 0; position: relative; box-sizing: border-box; }
            .summary-container { position: absolute; bottom: 80px; right: 40px; width: 320px; border: 1px solid #ccc; padding: 15px; background: white; border-radius: 4px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .summary-header { text-align: center; margin-bottom: 15px; border-bottom: 2px solid #1a73e8; padding-bottom: 10px; background: #1a73e8; color: white; border-radius: 4px 4px 0 0; margin: -15px -15px 15px -15px; padding: 12px 15px; }
            .summary-header h4 { margin: 0; font-size: 16px; font-weight: bold; }
            .summary-table { width: 100%; border-collapse: collapse; }
            .summary-table tr { border-bottom: 1px solid #e0e0e0; }
            .summary-table tr:last-child { border-bottom: none; }
            .summary-label { font-weight: bold; padding: 8px 10px; width: 40%; background-color: #f0f4f8; color: #333; }
            .summary-value { padding: 8px 10px; color: #555; }
            .print-date { text-align: right; font-size: 10px; color: #888; margin-top: 10px; border-top: 1px solid #e0e0e0; padding-top: 5px; }
          </style>
        </head>
        <body>
          <div class="summary-container">
            ${printContent.innerHTML}
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
      printWindow.close();
    }
  }

  isValidField(field: string) {
    return (
      this.compraForm.get(field)?.touched && this.compraForm.get(field)?.invalid
    );
  }

  submit() {
    //marcar como tocados todos los campos
    this.compraForm.markAllAsTouched();
    if (this.compraForm.invalid || !this.compra) {
      return;
    } else {
      this.spinner.show();
      //console.log(this.compraForm.value);
      const compra = {
        TipoCompra: +this.compraForm.get('tipo')?.value,
        CostoTotal: this.compraForm.get('costo_total')?.value,
        Observaciones: this.compraForm.get('observaciones')?.value,
      };
      //console.log(compra);

      this.apiService
        .post(ApiRequest.updateCompra + '/' + this.compra.id, compra)
        .subscribe({
          next: (resp) => {
            this.spinner.hide();
            // Backend anterior a v2.0.25: "compra no encontrada" llegaba como 200 con serverResponseCode 400
            if (esRespuestaDeError(resp)) {
              this.as.alertBasic(
                'Error',
                resp.serverResponseMessage || 'No se pudo actualizar la compra',
                'error',
              );
              return;
            }
            this.as.alertBasic('Exito', 'Compra actualizada', 'success');
            this.cerrarModal(true);
          },
          error: (err) => {
            this.as.alertBasic(
              'Error',
              mensajeDeError(err, 'No se pudo actualizar la compra'),
              'error',
            );
            this.spinner.hide();
          },
        });
    }
  }
}
