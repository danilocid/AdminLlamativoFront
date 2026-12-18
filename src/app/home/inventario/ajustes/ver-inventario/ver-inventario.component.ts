import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { ActivatedRoute, Router } from '@angular/router';
import {
  Inventory,
  InventoryDetail,
} from 'src/app/shared/models/inventory.model';
import { TableColumn } from 'src/app/shared/components/simple-table/simple-table.component';
import {
  esRespuestaDeError,
  mensajeDeError,
} from 'src/app/shared/models/api-response.model';
import { ApiResponse } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-ver-inventario',
  templateUrl: './ver-inventario.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [],
})
export class VerInventarioComponent implements OnInit {
  idInventario: string | null = null;
  movimiento: Inventory = {
    id: 0,
    costo_neto: 0,
    costo_imp: 0,
    entradas: 0,
    salidas: 0,
    tipo_movimiento: '',
    createdAt: '',
    name: '',
    observaciones: '',
  };
  articulos: InventoryDetail[] = [];
  date = new Date();

  columns: TableColumn<InventoryDetail>[] = [
    { key: 'producto.cod_interno', label: 'Codigo', sortable: true },
    { key: 'producto.descripcion', label: 'Articulo', sortable: true },
    { key: 'entradas', label: 'IN', sortable: true, type: 'number' },
    { key: 'salidas', label: 'OUT', sortable: true, type: 'number' },
    {
      key: 'costo_total',
      label: 'Costo total',
      sortable: true,
      format: (_value, row) =>
        '$' +
        new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(
          (row.costo_neto + row.costo_imp) * (row.entradas + row.salidas),
        ),
    },
  ];

  constructor(
    readonly titleService: Title,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
    readonly api: ApiService,
    readonly route: ActivatedRoute,
    readonly router: Router,
  ) {
    this.titleService.setTitle('Inventario - Ver');
    this.spinner.show();
    this.idInventario = this.route.snapshot.paramMap.get('id');
  }

  ngOnInit(): void {
    this.api
      .get<ApiResponse<Inventory> & { inventoryDetails: InventoryDetail[] }>(
        ApiRequest.getAllInventory + '/' + this.idInventario,
      )
      .subscribe({
        next: (resp) => {
          // Backend anterior a v2.0.25: el "no encontrado" llegaba como 200 con serverResponseCode 404
          if (esRespuestaDeError(resp)) {
            this.mostrarErrorYVolver(
              resp.serverResponseMessage ||
                'No se encontró el ajuste de inventario',
            );
            return;
          }
          this.movimiento = resp.data;
          this.articulos = resp.inventoryDetails;
          this.spinner.hide();
        },
        error: (error) => {
          const mensaje = mensajeDeError(
            error,
            'No se pudo cargar el ajuste de inventario',
          );
          // Si el ajuste no existe (404) no hay nada que mostrar: volver al listado
          if (error.status === 404) {
            this.mostrarErrorYVolver(mensaje);
            return;
          }
          this.spinner.hide();
          this.alertSV.alertBasic('Error', mensaje, 'error');
        },
      });
  }

  /** Muestra el error y vuelve al listado de ajustes tras 3 segundos */
  private mostrarErrorYVolver(mensaje: string): void {
    this.spinner.hide();
    this.alertSV.alertBasic('Error', mensaje, 'error');
    setTimeout(() => {
      this.router.navigate(['/inventario/ajustes']);
    }, 3000);
  }

  /** Vuelve al listado de ajustes conservando el estado (página/orden) */
  volver(): void {
    this.router.navigate(['/inventario/ajustes']);
  }
}
