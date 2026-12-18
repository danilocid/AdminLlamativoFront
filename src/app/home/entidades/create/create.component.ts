import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest, ServerResponse } from 'src/app/shared/constants';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { Entidad } from 'src/app/shared/models/entidad.model';
import { normalizarRut, validarRut } from 'src/app/shared/utils/validaRut';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';
import { Region } from 'src/app/shared/models/region.model';
import { Commune } from 'src/app/shared/models/commun.model';
import { ApiError, ApiResponse } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-create',
  templateUrl: './create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [],
})
export class CreateComponent implements OnInit {
  private apiService!: ApiService;
  clientForm!: FormGroup;
  rutCliente: string | null = null;
  cliente: Entidad = {} as Entidad;
  title = '';
  regions: Region[] = [];
  comunas: Commune[] = [];
  constructor(
    readonly titleService: Title,
    readonly router: Router,
    readonly spinner: NgxSpinnerService,
    readonly fb: FormBuilder,
    readonly http: HttpClient,
    readonly route: ActivatedRoute,
    readonly alertSV: AlertService
  ) {
    this.spinner.show();
    this.rutCliente = this.route.snapshot.paramMap.get('id');

    if (this.rutCliente != null) {
      this.titleService.setTitle('Editar Cliente');
      this.title = 'Editar Cliente';
    } else {
      this.titleService.setTitle('Crear Cliente');
      this.title = 'Crear Cliente';
    }
  }

  async ngOnInit(): Promise<void> {
    this.apiService = new ApiService(this.http);
    this.clientForm = this.fb.group({
      rut: ['', [Validators.required, validarRut]],
      nombre: ['', [Validators.required]],
      direccion: ['', [Validators.required]],
      comuna: ['Seleccione', [Validators.required]],
      region: ['Seleccione', [Validators.required]],
      mail: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.pattern('^[0-9]*$'), Validators.minLength(8)]],
      giro: ['', [Validators.required]],
      tipo: ['B'],
    });
    this.getRegions();
    if (this.rutCliente != null) {
      this.getClientData();
    } else {
      this.spinner.hide();
    }
  }
  /** Vuelve al listado de entidades conservando el estado (página/orden/búsqueda) */
  volver(): void {
    this.router.navigate(['/entidades']);
  }

  getRegions() {
    this.apiService.get(ApiRequest.getRegiones).subscribe({
      next: (response: ServerResponse) => {
        this.regions = response.data as Region[];
        if (this.rutCliente == null) {
          this.spinner.hide();
        }
      },
      error: (error: ServerResponse) => {
        this.spinner.hide();
        if (
          error.serverResponseMessage != null ||
          error.serverResponseMessage != '' ||
          error.serverResponseMessage != undefined
        ) {
          this.alertSV.alertBasic(
            'Error',
            error.serverResponseMessage,
            'error'
          );
        } else {
          this.alertSV.alertBasic(
            'Error',
            'Error al cargar las regiones',
            'error'
          );
        }
      },
    });
  }
  getComunas(idRegion: string) {
    this.apiService
      .get(ApiRequest.getComunasByIdRegion + idRegion)
      .subscribe({
        next: (response: ServerResponse) => {
          this.comunas = response.data as Commune[];
          this.spinner.hide();
        },
        error: (error: ServerResponse) => {
          this.spinner.hide();
          if (
            error.serverResponseMessage != null ||
            error.serverResponseMessage != '' ||
            error.serverResponseMessage != undefined
          ) {
            this.alertSV.alertBasic(
              'Error',
              error.serverResponseMessage,
              'error'
            );
          } else {
            this.alertSV.alertBasic(
              'Error',
              'Error al cargar las regiones',
              'error'
            );
          }
        },
      });
    this.spinner.hide();
  }

  getClientData() {
    //remove validation from rut
    this.clientForm.get('rut')?.clearValidators();
    this.apiService
      .get<ApiResponse<Entidad>>(ApiRequest.getEntities + '/' + this.rutCliente)
      .subscribe({
        next: (response) => {
          this.cliente = response.data;
          this.clientForm.patchValue({
            rut: this.cliente.rut,
            nombre: this.cliente.nombre,
            direccion: this.cliente.direccion,
            comuna: this.cliente.comuna.id.toString(),
            region: this.cliente.comuna.region.id.toString(),
            mail: this.cliente.mail,
            telefono: this.cliente.telefono,
            giro: this.cliente.giro,
            tipo: this.cliente.tipo,
          });
          //set the rut to readonly
          this.getComunas(this.cliente.comuna.region.id.toString());
        },
        error: (error: ApiError) => {
          this.spinner.hide();
          this.alertSV.alertBasic(
            'Error',
            mensajeDeError(error, 'No se pudo cargar la entidad'),
            'error',
          );
        },
      });
  }
  onChangeRegion() {
    this.spinner.show();
    this.clientForm.get('comuna')?.setValue('');
    this.getComunas(this.clientForm.get('region')?.value);
  }
  isValidField(field: string) {
    return (
      this.clientForm.controls[field].errors &&
      this.clientForm.controls[field].touched
    );
  }
  isEditable() {
    return this.rutCliente != null;
  }
  onSubmit() {
    //check if the form is valid
    this.clientForm.markAllAsTouched();
    if (this.clientForm.invalid) {
      return Object.values(this.clientForm.controls).forEach((control) => {
        control.markAsTouched();
      });
    }
    this.spinner.show();
    if (this.rutCliente == '' || this.rutCliente == null) {
      //reescribe el rut para que sea valido
      this.clientForm
        .get('rut')
        ?.setValue(normalizarRut(this.clientForm.get('rut')?.value));
      const body = {
        rut: this.clientForm.get('rut')?.value,
        nombre: this.clientForm.get('nombre')?.value,
        giro: this.clientForm.get('giro')?.value,
        direccion: this.clientForm.get('direccion')?.value,
        id_comuna: +this.clientForm.get('comuna')?.value,
        mail: this.clientForm.get('mail')?.value,
        telefono: +this.clientForm.get('telefono')?.value.toString(),
        tipo: this.clientForm.get('tipo')?.value,
      };
      //se crea el cliente
      this.apiService.post(ApiRequest.getEntities, body).subscribe({
        next: () => {
          this.spinner.hide();

          this.spinner.hide();
          this.alertSV.alertBasic('Exito', 'Cliente creado', 'success');
          this.router.navigate(['/clientes']);
        },
        error: (error: ServerResponse) => {
          this.spinner.hide();
          console.warn(error);
          this.alertSV.alertBasic(
            'Error',
            error.serverResponseMessage,
            'error'
          );
        },
      });
    } else {
      //reescribe el rut para que sea valido
      this.clientForm
        .get('rut')
        ?.setValue(normalizarRut(this.clientForm.get('rut')?.value));
      //se edita el cliente
      const body = {
        rut: this.clientForm.get('rut')?.value,
        nombre: this.clientForm.get('nombre')?.value,
        giro: this.clientForm.get('giro')?.value,
        direccion: this.clientForm.get('direccion')?.value,
        id_comuna: +this.clientForm.get('comuna')?.value,
        mail: this.clientForm.get('mail')?.value,
        telefono: +this.clientForm.get('telefono')?.value.toString(),
        tipo: this.clientForm.get('tipo')?.value,
      };
      this.apiService.patch(ApiRequest.getEntities, body).subscribe({
        next: () => {
          this.spinner.hide();

          this.spinner.hide();
          this.alertSV.alertBasic('Exito', 'Cliente editado', 'success');
        },
        error: (error: HttpErrorResponse) => {
          this.spinner.hide();
          console.warn(error.error);
          this.alertSV.alertBasic(
            'Error',
            error.error.serverResponseMessage,
            'error'
          );
        },
      });
    }
  }
}
