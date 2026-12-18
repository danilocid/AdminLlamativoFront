import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { ApiService, ParametrosConsulta } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { HttpClient } from '@angular/common/http';
import { Product } from '../../../shared/models/product.model';
import {
  TableColumn,
  DataRequestEvent,
} from 'src/app/shared/components/simple-table/simple-table.component';
import {
  ListState,
  ListStateService,
} from 'src/app/shared/services/list-state.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { abrirModalEtiquetas } from '../label-modal/label-modal.component';
import { ApiResponse } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-articulos',
  templateUrl: './articulos.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./articulos.component.css'],
})
export class ArticulosComponent implements OnInit {
  /** Clave en localStorage donde se guarda el estado de este listado */
  static readonly LIST_STATE_KEY = 'articulos';

  products: Product[] = [];
  totalRecords = 0;
  loading = false;
  active = false;
  stock = true;
  includeDeprecated = false;
  searchTerm = '';
  /** Estado anterior del listado, restaurado al volver desde el detalle */
  initialState: ListState | null = null;
  private apiService!: ApiService;
  private lastEvent: DataRequestEvent | null = null;

  formatCurrency = (value: number) =>
    '$' + value.toFixed(0).replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');

  columns: TableColumn[] = [
    { key: 'id', label: 'Id' },
    { key: 'cod_interno', label: 'Interno' },
    { key: 'cod_barras', label: 'Barra' },
    { key: 'descripcion', label: 'Descripcion' },
    { key: 'stock', label: 'Stock' },
    {
      key: 'costo',
      label: 'Costo',
      sortable: false,
      valueGetter: (row: Product) =>
        this.formatCurrency((row.costo_imp || 0) + (row.costo_neto || 0)),
    },
    {
      key: 'pvp',
      label: 'PVP',
      sortable: false,
      valueGetter: (row: Product) =>
        this.formatCurrency((row.venta_imp || 0) + (row.venta_neto || 0)),
    },
    {
      key: 'activo',
      label: 'Activo',
      sortable: false,
      valueGetter: (row: Product) => (row.activo ? 'Activo' : 'Inactivo'),
    },
    {
      key: 'deprecado',
      label: 'Deprecado',
      sortable: false,
      valueGetter: (row: Product) =>
        row.deprecado ? '⚠️ Deprecado' : '✅ Vigente',
    },
    {
      key: 'publicado',
      label: 'Publicado',
      valueGetter: (row: Product) => (row.publicado ? 'Si' : 'No'),
    },
  ];

  constructor(
    readonly titleService: Title,
    readonly http: HttpClient,
    readonly router: Router,
    readonly listStateSV: ListStateService,
    private modalService: NgbModal,
  ) {
    this.titleService.setTitle('Articulos');
  }

  ngOnInit() {
    this.apiService = new ApiService(this.http);

    const state = this.listStateSV.load<{
      searchTerm: string;
      active: boolean;
      stock: boolean;
      includeDeprecated: boolean;
    }>(ArticulosComponent.LIST_STATE_KEY);
    if (state?.extra) {
      this.searchTerm = state.extra['searchTerm'] ?? '';
      this.active = state.extra['active'] ?? this.active;
      this.stock = state.extra['stock'] ?? this.stock;
      this.includeDeprecated =
        state.extra['includeDeprecated'] ?? this.includeDeprecated;
    }
    this.initialState = state;
  }

  onDataRequest(event: DataRequestEvent): void {
    this.loading = true;
    this.lastEvent = event;

    const columnMap: Record<string, string> = {
      id: 'id',
      cod_interno: 'cod_interno',
      cod_barras: 'cod_barras',
      descripcion: 'descripcion',
      stock: 'stock',
      publicado: 'publicado',
    };

    const params: ParametrosConsulta = {
      page: event.page,
      param: this.searchTerm || '',
      order: columnMap[event.sortColumn] || 'id',
      sort: event.sortDirection?.toUpperCase() || 'ASC',
      stock: this.stock,
      active: this.active,
      includeDeprecated: this.includeDeprecated,
    };

    // Se persiste el estado para restaurarlo al volver desde el detalle
    this.listStateSV.save(ArticulosComponent.LIST_STATE_KEY, {
      page: event.page,
      pageSize: event.pageSize,
      sortColumn: event.sortColumn,
      sortDirection: event.sortDirection,
      searchTerm: event.searchTerm,
      extra: {
        searchTerm: this.searchTerm,
        active: this.active,
        stock: this.stock,
        includeDeprecated: this.includeDeprecated,
      },
    });

    this.apiService
      .getWithParams<ApiResponse<{ products: Product[]; count: number }>>(
        ApiRequest.getArticulos,
        params,
      )
      .subscribe((response) => {
        this.products = response.data.products || [];
        this.totalRecords = +response.data.count || 0;
        this.loading = false;
      });
  }

  search(): void {
    this.onDataRequest(
      this.lastEvent || {
        page: 1,
        pageSize: 10,
        sortColumn: 'id',
        sortDirection: 'asc',
        searchTerm: this.searchTerm,
      },
    );
  }

  changeStock(): void {
    this.stock = !this.stock;
    this.search();
  }

  changeActive(): void {
    this.active = !this.active;
    this.search();
  }

  changeDeprecated(): void {
    this.includeDeprecated = !this.includeDeprecated;
    this.search();
  }

  onView(row: Product): void {
    this.router.navigate(['/articulos/ver', row.id]);
  }

  rowLink = (row: Product): string => '/articulos/ver/' + row.id;

  onEdit(row: Product): void {
    this.router.navigate(['/articulos/editar', row.id]);
  }

  onImprimirEtiquetas(row: Product): void {
    abrirModalEtiquetas(this.modalService, row);
  }
}
