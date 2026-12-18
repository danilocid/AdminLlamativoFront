import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiResponse, Sale, VentaMl } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-vincular-venta-existente',
  templateUrl: './vincular-venta-existente.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [],
})
export class VincularVentaExistenteComponent implements OnInit {
  @Input() ventaMl: VentaMl | null = null;
  @Output() cerrado = new EventEmitter<void>();
  @Output() vinculada = new EventEmitter<void>();

  ventas: Sale[] = [];
  ventaSeleccionada: number | null = null;
  search = '';
  searching = false;
  procesando = false;

  constructor(
    readonly spinner: NgxSpinnerService,
    readonly api: ApiService,
    readonly alertSV: AlertService,
  ) {}

  ngOnInit(): void {
    this.loadVentas();
  }

  loadVentas(): void {
    this.searching = true;
    this.spinner.show();

    let url = `${ApiRequest.getSales}?page=1&order=fecha&sort=DESC&filtro=sin_ml`;
    if (this.search) {
      url += `&param=${this.search}`;
    }

    this.api.get<ApiResponse<Sale[]>>(url).subscribe({
      next: (resp) => {
        this.spinner.hide();
        this.searching = false;
        if (resp.serverResponseCode === 200) {
          this.ventas = resp.data || [];
        }
      },
      error: () => {
        this.spinner.hide();
        this.searching = false;
      },
    });
  }

  onSearch(): void {
    this.loadVentas();
  }

  seleccionar(ventaId: number): void {
    this.ventaSeleccionada = ventaId;
  }

  vincular(): void {
    if (!this.ventaSeleccionada || !this.ventaMl) {
      this.alertSV.alertBasic('Aviso', 'Debe seleccionar una venta', 'info');
      return;
    }

    this.procesando = true;
    this.spinner.show();

    const dto = {
      venta_ml_id: this.ventaMl.id,
      venta_id: this.ventaSeleccionada,
    };

    this.api
      .post<ApiResponse<{ venta_id: number }>>(ApiRequest.vincularVentaExistente, dto)
      .subscribe({
      next: (resp) => {
        this.spinner.hide();
        this.procesando = false;
        if (resp.serverResponseCode === 200) {
          this.alertSV.alertBasic(
            'Vinculada',
            `Venta ML vinculada a la venta #${resp.data.venta_id}`,
            'success',
          );
          this.vinculada.emit();
          this.cerrar();
        } else {
          this.alertSV.alertBasic('Error', resp.serverResponseMessage, 'error');
        }
      },
      error: (err) => {
        this.spinner.hide();
        this.procesando = false;
        const msg = err.error?.serverResponseMessage || 'Error al vincular la venta';
        this.alertSV.alertBasic('Error', msg, 'error');
      },
    });
  }

  cerrar(): void {
    this.cerrado.emit();
  }

  formatCurrency(value: number): string {
    if (!value && value !== 0) return '$0';
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(value);
  }

  formatDate(date: Date | string | null): string {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
