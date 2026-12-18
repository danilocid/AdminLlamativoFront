import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';
import { ApiError, ApiResponse, ReportDataType } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-agregar-datos-reporte',
  templateUrl: './agregarDatosReporte.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./agregarDatosReporte.component.css'],
})
export class AgregarDatosReporteComponent implements OnInit {
  @Input() show = false;
  @Output() cerrado = new EventEmitter<boolean>();
  @Input() month = 0;
  @Input() year = 2024;

  tipoDatoForm!: FormGroup;
  results: ReportDataType[] = [];

  constructor(
    readonly fb: FormBuilder,
    readonly apiService: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly as: AlertService
  ) {}

  monthNames = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];

  ngOnInit() {
    this.getReportDataTypes();
    this.tipoDatoForm = this.fb.group({});
  }
  /**
   * Cierra el modal y avisa a la pantalla que lo abrió. `guardado` indica si
   * hubo cambios: solo entonces se recarga el listado (antes se recargaba la
   * página completa).
   */
  cerrarModal(guardado = false) {
    this.show = false;
    this.cerrado.emit(guardado);
    // La próxima vez el formulario se abre vacío
    this.tipoDatoForm.reset();
  }
  isValidField(field: string) {
    return (
      this.tipoDatoForm.get(field)?.touched &&
      this.tipoDatoForm.get(field)?.invalid
    );
  }
  submit() {
    //marcar campos como tocados
    Object.values(this.tipoDatoForm.controls).forEach((control) => {
      control.markAsTouched();
    });
    //create report data body
    // transformar el objeto a un array de objetos, con id y valor
    const data = [];
    for (const key in this.tipoDatoForm.value) {
      data.push({ id: key, valor: this.tipoDatoForm.value[key] });
    }

    const body = {
      mes: +this.month + 1,
      año: +this.year,
      data: data,
    };
    if (this.tipoDatoForm.valid) {
      this.spinner.show();
      this.apiService.post(ApiRequest.getReportData, body).subscribe({
        next: (result) => {
          this.spinner.hide();
          this.as.alertBasic('Exito', result.serverResponseMessage, 'success');
          this.cerrarModal(true);
        },
        error: (error: ApiError) => {
          console.warn(error);
          this.as.alertBasic('Error', mensajeDeError(error, 'No se pudieron guardar los datos del reporte'), 'error');
          this.spinner.hide();
        },
      });
    }
  }
  formDataType(item: ReportDataType) {
    if (item.isNumber) {
      return 'number';
    } else {
      return 'text';
    }
  }
  getReportDataTypes() {
    this.apiService
      .getWithParams<ApiResponse<ReportDataType[]>>(ApiRequest.getTipoDatosReportes, {
        activo: 1,
      })
      .subscribe({
        next: (result) => {
          this.results = result.data;
          //console.table(this.results);
          if (this.results.length != 0) {
            this.results.forEach((element) => {
              // console.log(element);
              if (element.isNumber) {
                this.tipoDatoForm.addControl(
                  String(element.id),
                  this.fb.control('', [Validators.required, Validators.min(0)])
                );
              } else {
                this.tipoDatoForm.addControl(
                  String(element.id),
                  this.fb.control('', [Validators.required])
                );
              }
            });
          }
        },
        error: (error: ApiError) => {
          console.warn(error);
          this.as.alertBasic('Error', mensajeDeError(error, 'No se pudieron cargar los tipos de dato'), 'error');
          this.spinner.hide();
        },
      });
  }
}
