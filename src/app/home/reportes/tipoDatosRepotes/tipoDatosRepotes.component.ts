import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import { TableColumn } from 'src/app/shared/components/simple-table/simple-table.component';
import {
  ListState,
  ListStateService,
} from 'src/app/shared/services/list-state.service';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';
import { ApiError, ApiResponse, ReportDataType } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-tipo-datos-repotes',
  templateUrl: './tipoDatosRepotes.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./tipoDatosRepotes.component.css'],
})
export class TipoDatosRepotesComponent implements OnInit {
  /** Clave en localStorage donde se guarda el estado de este listado */
  static readonly LIST_STATE_KEY = 'reportes-tipos-datos';

  tiposDatos: ReportDataType[] = [];
  showModal = false;
  tipoDato: ReportDataType | null = null;
  /** Estado anterior de la tabla, restaurado al volver a la lista */
  initialState: ListState | null = null;

  // Configuración de columnas para la tabla Angular pura
  tableColumns: TableColumn<ReportDataType>[] = [
    { key: 'id', label: 'Id', sortable: true },
    { key: 'dato', label: 'Dato', sortable: true },
    { key: 'orden', label: 'Orden', sortable: true },
    {
      key: 'isNumber',
      label: 'Numero',
      sortable: true,
      format: (value) => (value ? 'Si' : 'No'),
    },
    {
      key: 'isMoney',
      label: 'Moneda',
      sortable: true,
      format: (value) => (value ? 'Si' : 'No'),
    },
    {
      key: 'activo',
      label: 'Activo',
      sortable: true,
      format: (value) => (value ? 'Activo' : 'Inactivo'),
    },
  ];

  constructor(
    readonly titleService: Title,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
    readonly apiService: ApiService,
    readonly listStateSV: ListStateService,
  ) {
    this.titleService.setTitle('Tipos de datos reportes');
  }

  showModalCreate() {
    this.tipoDato = null;
    this.showModal = true;
  }

  showModalEdit(tipoDato: ReportDataType) {
    this.tipoDato = tipoDato;
    this.showModal = true;
  }

  onCloseForm(guardado: boolean) {
    this.showModal = false;
    this.tipoDato = null;
    if (guardado) {
      this.spinner.show();
      this.getData();
    }
  }

  ngOnInit() {
    const state = this.listStateSV.load(
      TipoDatosRepotesComponent.LIST_STATE_KEY,
    );
    this.initialState = state;

    this.spinner.show();
    this.getData();
  }

  /** Se dispara ante cada cambio de página, orden o búsqueda de la tabla */
  onStateChange(state: ListState): void {
    this.listStateSV.save(TipoDatosRepotesComponent.LIST_STATE_KEY, {
      page: state.page,
      pageSize: state.pageSize,
      sortColumn: state.sortColumn,
      sortDirection: state.sortDirection,
      searchTerm: state.searchTerm,
    });
  }

  private getData() {
    this.apiService.get<ApiResponse<ReportDataType[]>>(ApiRequest.getTipoDatosReportes).subscribe({
      next: (result) => {
        this.tiposDatos = result.data;
        this.spinner.hide();
      },
      error: (error: ApiError) => {
        console.warn(error);
        this.alertSV.alertBasic('Error', mensajeDeError(error, 'No se pudieron cargar los tipos de dato'), 'error');
        this.spinner.hide();
      },
    });
  }
}
