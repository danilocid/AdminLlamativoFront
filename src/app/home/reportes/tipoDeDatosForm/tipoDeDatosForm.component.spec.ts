/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { of } from 'rxjs';
import { ReportDataType } from 'src/app/shared/models';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { TipoDeDatosFormComponent } from './tipoDeDatosForm.component';

describe('TipoDeDatosFormComponent', () => {
  let component: TipoDeDatosFormComponent;
  let api: jasmine.SpyObj<ApiService>;

  const ventasDiarias: ReportDataType = {
    id: 12,
    dato: 'Ventas diarias',
    orden: 3,
    isNumber: true,
    isMoney: 1,
    activo: true,
  };

  /** Simula que la pantalla padre cambia el tipo de dato que se edita */
  const recibir = (tipoDato: ReportDataType | null) => {
    component.tipoDato = tipoDato;
    component.ngOnChanges();
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['post', 'patch']);
    api.post.and.returnValue(of({ serverResponseCode: 201, data: {} }));
    api.patch.and.returnValue(of({ serverResponseCode: 200, data: {} }));

    TestBed.configureTestingModule({
      providers: [
        TipoDeDatosFormComponent,
        FormBuilder,
        { provide: ApiService, useValue: api },
        {
          provide: AlertService,
          useValue: jasmine.createSpyObj('AlertService', ['alertBasic']),
        },
        {
          provide: NgxSpinnerService,
          useValue: jasmine.createSpyObj('NgxSpinnerService', ['show', 'hide']),
        },
      ],
    });
    component = TestBed.inject(TipoDeDatosFormComponent);
    component.ngOnInit();
  });

  it('al editar carga los valores del tipo de dato', () => {
    recibir(ventasDiarias);

    expect(component.idTipoDato).toBe(12);
    expect(component.tipoDatoForm.value.dato).toBe('Ventas diarias');
  });

  it('al pasar de editar a crear deja el formulario vacío y crea uno nuevo', () => {
    recibir(ventasDiarias);
    recibir(null);
    component.tipoDatoForm.patchValue({ dato: 'Gastos fijos' });

    component.submit();

    expect(component.idTipoDato).toBe(0);
    expect(api.patch).not.toHaveBeenCalled();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('avisa al cerrarse si hubo cambios, sin recargar la página', () => {
    const avisos: boolean[] = [];
    component.cerrado.subscribe((guardado) => avisos.push(guardado));
    recibir(ventasDiarias);

    component.submit();
    component.cerrarModal();

    expect(avisos).toEqual([true, false]);
    expect(component.show).toBeFalse();
  });
});
