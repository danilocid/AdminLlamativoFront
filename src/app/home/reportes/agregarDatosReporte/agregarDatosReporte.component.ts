import { HttpClient } from '@angular/common/http';
import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';

@Component({
  standalone: false,
  selector: 'app-agregar-datos-reporte',
  templateUrl: './agregarDatosReporte.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./agregarDatosReporte.component.css'],
})
export class AgregarDatosReporteComponent implements OnInit {
  @Input() show = false;
  @Input() month = 0;
  @Input() year = 2024;

  tipoDatoForm!: FormGroup;
  results: any[] = [];
  private apiService!: ApiService;

  constructor(
    readonly fb: FormBuilder,
    readonly http: HttpClient,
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
  cerrarModal() {
    this.show = false;
    window.location.reload();
  }
  isValidField(field: any) {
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
      this.apiService = new ApiService(this.http);
      this.apiService.post(ApiRequest.getReportData, body).subscribe({
        next: (result: any) => {
          this.spinner.hide();
          this.as.alertBasic('Exito', result.serverResponseMessage, 'success');
          setTimeout(() => {
            this.cerrarModal();
          }, 3000);
        },
        error: (error: any) => {
          console.warn(error);
          this.as.alertBasic('Error', mensajeDeError(error, 'No se pudieron guardar los datos del reporte'), 'error');
          this.spinner.hide();
        },
      });
    }
  }
  formDataType(item: any) {
    if (item.isNumber) {
      return 'number';
    } else {
      return 'text';
    }
  }
  getReportDataTypes() {
    this.apiService = new ApiService(this.http);
    this.apiService
      .getWithParams(ApiRequest.getTipoDatosReportes, {
        activo: 1,
      })
      .subscribe({
        next: (result: any) => {
          this.results = result.data;
          //console.table(this.results);
          if (this.results.length != 0) {
            this.results.forEach((element: any) => {
              // console.log(element);
              if (element.isNumber) {
                this.tipoDatoForm.addControl(
                  element.id,
                  this.fb.control('', [Validators.required, Validators.min(0)])
                );
              } else {
                this.tipoDatoForm.addControl(
                  element.id,
                  this.fb.control('', [Validators.required])
                );
              }
            });
          }
        },
        error: (error: any) => {
          console.warn(error);
          this.as.alertBasic('Error', mensajeDeError(error, 'No se pudieron cargar los tipos de dato'), 'error');
          this.spinner.hide();
        },
      });
  }
}
