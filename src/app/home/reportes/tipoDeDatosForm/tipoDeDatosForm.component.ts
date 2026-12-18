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
  ApiError,
  ApiResponse,
  esRespuestaDeError,
  mensajeDeError,
} from 'src/app/shared/models/api-response.model';
import { ReportDataType } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-tipo-de-datos-form',
  templateUrl: './tipoDeDatosForm.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./tipoDeDatosForm.component.css'],
})
export class TipoDeDatosFormComponent implements OnInit, OnChanges {
  @Input() show = false;
  @Output() cerrado = new EventEmitter<boolean>();
  @Input() tipoDato: ReportDataType | null = null;
  idTipoDato = 0;
  tipoDatoForm!: FormGroup;

  constructor(
    readonly fb: FormBuilder,
    readonly apiService: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly as: AlertService
  ) {}

  ngOnInit() {
    this.tipoDatoForm = this.fb.group({
      dato: ['', [Validators.required, Validators.minLength(3)]],
      orden: [1, [Validators.required, Validators.min(1)]],
      isNumber: [0, [Validators.required]],
      isMoney: [0, [Validators.required]],
      activo: [1, [Validators.required]],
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

  isValidField(field: string) {
    return (
      this.tipoDatoForm.get(field)?.touched &&
      this.tipoDatoForm.get(field)?.invalid
    );
  }
  ngOnChanges() {
    // La primera vez llega antes de ngOnInit, sin formulario
    if (!this.tipoDatoForm) return;
    if (!this.tipoDato) {
      // Modo crear: sin la recarga de página, el formulario podía conservar
      // el id y los valores del último tipo editado
      this.idTipoDato = 0;
      this.tipoDatoForm.reset({
        dato: '',
        orden: 1,
        isNumber: 0,
        isMoney: 0,
        activo: 1,
      });
      return;
    }
    this.idTipoDato = this.tipoDato.id;
    this.tipoDatoForm.patchValue({
      dato: this.tipoDato.dato,
      orden: this.tipoDato.orden,
      isNumber: this.tipoDato.isNumber,
      isMoney: this.tipoDato.isMoney,
      activo: this.tipoDato.activo,
    });
  }
  submit() {
    this.tipoDatoForm.markAllAsTouched();
    if (this.tipoDatoForm.invalid) {
      return;
    }
    this.spinner.show();
    //trim values from form
    this.tipoDatoForm.value.dato = this.tipoDatoForm.value.dato.trim();
    const body = {
      dato: this.tipoDatoForm.value.dato,
      orden: +this.tipoDatoForm.value.orden,
      isNumber: +this.tipoDatoForm.value.isNumber,
      isMoney: +this.tipoDatoForm.value.isMoney,
      activo: +this.tipoDatoForm.value.activo,
    };
    if (this.idTipoDato != 0) {
      this.apiService
        .patch(
          ApiRequest.getTipoDatosReportes + '/' + this.idTipoDato,
          body
        )
        .subscribe({
          next: (result: ApiResponse) => {
            this.spinner.hide();
            // Backend anterior a v2.0.25: "no encontrado" llegaba como 200 con serverResponseCode 404
            if (esRespuestaDeError(result)) {
              this.as.alertBasic(
                'Error',
                result.serverResponseMessage ||
                  'No se pudo actualizar el tipo de dato',
                'error',
              );
              return;
            }
            this.as.alertBasic('Exito', result.serverResponseMessage, 'success');
            this.cerrarModal(true);
          },
          error: (error: ApiError) => {
            console.warn(error);
            this.as.alertBasic(
              'Error',
              mensajeDeError(error, 'No se pudo actualizar el tipo de dato'),
              'error',
            );
            this.spinner.hide();
          },
        });
    } else {
      this.apiService
        .post(ApiRequest.getTipoDatosReportes, body)
        .subscribe({
          next: (result) => {
            this.as.alertBasic('Exito', result.serverResponseMessage, 'success');
            this.spinner.hide();
            this.cerrarModal(true);
          },
          error: (error: ApiError) => {
            console.warn(error);
            this.as.alertBasic(
              'Error',
              mensajeDeError(error, 'No se pudo crear el tipo de dato'),
              'error',
            );
            this.spinner.hide();
          },
        });
    }
  }
}
