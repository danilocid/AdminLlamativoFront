import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { ActivatedRoute, Router } from '@angular/router';
import { Product } from 'src/app/shared/models/product.model';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { abrirModalEtiquetas } from '../label-modal/label-modal.component';
import { TableColumn } from 'src/app/shared/components/simple-table/simple-table.component';
import { ApiResponse, ProductMovement } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-ver-articulos',
  templateUrl: './verArticulos.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [],
})
export class VerArticulosComponent implements OnInit {
  idProducto: string | null = null;
  producto: Product = {} as Product;
  movimientos: ProductMovement[] = [];
  date = new Date();

  columns: TableColumn<ProductMovement>[] = [
    { key: 'id', label: 'Id', sortable: true },
    { key: 'movimiento.tipo_movimiento', label: 'Movimiento', sortable: true },
    { key: 'cantidad', label: 'Cantidad', sortable: true, type: 'number' },
    {
      key: 'createdAt',
      label: 'Fecha',
      sortable: true,
      type: 'date',
      format: (_value, row) =>
        row.createdAt
          ? new Date(row.createdAt).toLocaleDateString('es-CL') +
            ' ' +
            new Date(row.createdAt).toLocaleTimeString('es-CL', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '',
    },
  ];

  constructor(
    readonly titleService: Title,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
    readonly api: ApiService,
    readonly route: ActivatedRoute,
    readonly router: Router,
    private modalService: NgbModal,
  ) {
    this.titleService.setTitle('Articulos - Ver');
    this.spinner.show();
    this.idProducto = this.route.snapshot.paramMap.get('id');
  }

  ngOnInit() {
    this.getProductMovements();
  }

  /** Vuelve al listado de articulos conservando el estado (página/orden/búsqueda) */
  volver(): void {
    this.router.navigate(['/articulos']);
  }

  openLabelModal() {
    abrirModalEtiquetas(this.modalService, this.producto);
  }

  private getProductMovements() {
    this.api
      .get<ApiResponse<{ product: Product; movements: ProductMovement[] }>>(
        ApiRequest.getMovimientosArticulosById + this.idProducto,
      )
      .subscribe({
        next: (resp) => {
          this.movimientos = resp.data.movements;
          this.producto = resp.data.product;
          this.spinner.hide();
        },
        error: (error) => {
          this.spinner.hide();
          this.alertSV.alertBasic(
            'Error',
            error.error.serverResponseMessage,
            'error',
          );
        },
      });
  }

  onViewMovement(movement: ProductMovement) {
    const link = this.movementLink(movement);
    if (link !== '#') {
      window.open(link, '_blank');
    }
  }

  movementLink = (movement: ProductMovement): string => {
    if (movement.movimiento.tipo_movimiento === 'Venta') {
      return '/ventas/ver/' + movement.id_movimiento;
    } else if (movement.movimiento.tipo_movimiento === 'Recepcion') {
      return '/inventario/recepciones/ver/' + movement.id_movimiento;
    } else if (movement.movimiento.tipo_movimiento === 'Ajuste de inventario') {
      return '/inventario/ajustes/ver/' + movement.id_movimiento;
    } else {
      return '#';
    }
  };
}
