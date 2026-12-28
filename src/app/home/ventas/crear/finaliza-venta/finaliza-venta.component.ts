import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import { Entidad } from '../../../../shared/models/entidad.model';
import { Router } from '@angular/router';
import { ProductCart } from 'src/app/shared/models/product.model';
import { DocumentType } from 'src/app/shared/models/documentType.model';
import { PaymentMethod } from 'src/app/shared/models/paymentMethod.model';
import {
  ApiError,
  ApiResponse,
  mensajeDeError,
} from 'src/app/shared/models/api-response.model';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ExtraSalesCostModalComponent } from '../extra-sales-cost-modal/extra-sales-cost-modal.component';
import {
  CostoExtraVenta,
  CrearVentaPayload,
  construirVentaPayload,
} from '../venta.utils';

/** `GET /common/document-types`: además de `data` trae el último folio emitido por tipo */
type TiposDocumentoResponse = ApiResponse<DocumentType[]> & {
  lastDocumentType: { documentType: number; lastDocument: number }[];
};

@Component({
  standalone: false,
  selector: 'app-finaliza-venta',
  templateUrl: './finaliza-venta.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./finaliza-venta.component.css'],
})
export class FinalizaVentaComponent implements OnInit {
  clientForm!: FormGroup;
  clients: Entidad[] = [];
  documentTypes: DocumentType[] = [];
  medioDePago: PaymentMethod[] = [];
  extraCosts: CostoExtraVenta[] = [];
  @Input() productsCart: ProductCart[] = [];

  constructor(
    readonly fb: FormBuilder,
    readonly apiService: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
    readonly router: Router,
    private modalService: NgbModal,
  ) {}

  ngOnInit() {
    this.spinner.show();
    this.clientForm = this.fb.group({
      id_cliente: [null, Validators.required],
      id_medio_pago: [null, Validators.required],
      id_tipo_documento: [null, Validators.required],
      numero_documento: ['1', Validators.required],
      pendiente_pago: [false],
    });
    this.loadData();
  }

  changeDocumentType() {
    const documentType = this.clientForm.value.id_tipo_documento;
    const lastEmited =
      this.documentTypes.find((document) => document.id === +documentType)
        ?.lastEmited ?? 0;
    this.clientForm.controls['numero_documento'].setValue(lastEmited + 1);
  }

  /** Error al cargar datos: 403 vuelve al login (401 ya lo maneja el interceptor) */
  private manejarErrorDeCarga(error: ApiError) {
    this.spinner.hide();
    if (error.status === 403) {
      this.router.navigate(['/login']);
      return;
    }
    this.alertSV.alertBasic(
      'Error',
      mensajeDeError(error, 'No se pudieron cargar los datos'),
      'error',
    );
  }

  loadData() {
    this.spinner.show();

    this.apiService
      .get<ApiResponse<{ entities: Entidad[] }>>(ApiRequest.getEntities + '?t=c')
      .subscribe({
        next: (resp) => {
          this.clients = resp.data.entities;
          this.spinner.hide();
        },
        error: (error: ApiError) => this.manejarErrorDeCarga(error),
      });

    this.apiService
      .get<TiposDocumentoResponse>(ApiRequest.getTipoDocumento)
      .subscribe({
        next: (resp) => {
          // Último folio emitido de cada tipo de documento (para sugerir el siguiente)
          this.documentTypes = resp.data.map((documentType) => ({
            ...documentType,
            lastEmited:
              resp.lastDocumentType.find(
                (last) => last.documentType === documentType.id,
              )?.lastDocument || 0,
          }));
          this.spinner.hide();
        },
        error: (error: ApiError) => this.manejarErrorDeCarga(error),
      });

    this.apiService
      .get<ApiResponse<PaymentMethod[]>>(ApiRequest.getMedioPago)
      .subscribe({
        next: (resp) => {
          this.medioDePago = resp.data;
          this.spinner.hide();
        },
        error: (error: ApiError) => this.manejarErrorDeCarga(error),
      });
  }

  generarVenta() {
    const form = this.clientForm.value;

    if (!form.id_cliente) {
      this.alertSV.alertBasic('Aviso', 'Debe seleccionar un cliente', 'info');
      return;
    }
    if (!form.id_medio_pago) {
      this.alertSV.alertBasic(
        'Aviso',
        'Debe seleccionar un medio de pago',
        'info',
      );
      return;
    }
    if (!form.id_tipo_documento) {
      this.alertSV.alertBasic(
        'Aviso',
        'Debe seleccionar un tipo de documento',
        'info',
      );
      return;
    }

    const venta: CrearVentaPayload = construirVentaPayload(
      form,
      this.productsCart,
      this.extraCosts,
    );

    this.spinner.show();
    this.apiService
      .post<ApiResponse<{ id: number; collectionAccount: string | null }>>(
        ApiRequest.getSales,
        venta,
      )
      .subscribe({
        next: (resp) => {
          this.spinner.hide();
          // Cuenta donde Finanzas registró el cobro, si el medio de pago tiene una
          const cuenta = resp.data?.collectionAccount;
          this.alertSV.alertBasic(
            'Aviso',
            venta.pendiente_pago
              ? 'Venta generada correctamente. Quedó pendiente de pago en Finanzas → Por cobrar.'
              : cuenta
                ? `Venta generada correctamente. Cobro registrado en ${cuenta}.`
                : 'Venta generada correctamente',
            'success',
          );
          this.router.navigate(['/ventas']);
        },
        error: (error: ApiError) => {
          this.spinner.hide();
          // El backend explica el motivo (sin stock, documento repetido, etc.)
          this.alertSV.alertBasic(
            'Error al generar la venta',
            mensajeDeError(error, 'No se pudo generar la venta'),
            'error',
          );
        },
      });
  }

  showExtraSalesCostModal() {
    const modalRef = this.modalService.open(ExtraSalesCostModalComponent, {
      size: 'md',
      animation: true,
      backdrop: false,
      keyboard: false,
      centered: true,
    });

    if (this.productsCart.length === 1) {
      modalRef.componentInstance.productId = this.productsCart[0].id;
    }

    modalRef.result.then(
      (result: CostoExtraVenta[] | undefined) => {
        if (result) {
          this.extraCosts = result;
        }
      },
      () => {
        // Cerrado con la X: se conservan el carrito y los costos ya cargados
      },
    );
  }
}
