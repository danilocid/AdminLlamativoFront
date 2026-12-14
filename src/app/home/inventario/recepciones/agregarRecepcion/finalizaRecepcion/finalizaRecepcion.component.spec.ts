/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { NEVER, of, throwError } from 'rxjs';
import { ProductCart } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import { FinalizaRecepcionComponent } from './finalizaRecepcion.component';

describe('FinalizaRecepcionComponent', () => {
  let component: FinalizaRecepcionComponent;
  let alertSV: jasmine.SpyObj<AlertService>;
  let router: jasmine.SpyObj<Router>;
  let post: jasmine.Spy;

  beforeEach(() => {
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', [
      'alertBasic',
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [FinalizaRecepcionComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AlertService, useValue: alertSV },
        { provide: Router, useValue: router },
        {
          provide: NgxSpinnerService,
          useValue: jasmine.createSpyObj('NgxSpinnerService', ['show', 'hide']),
        },
      ],
    }).overrideTemplate(FinalizaRecepcionComponent, '');

    component = TestBed.createComponent(
      FinalizaRecepcionComponent,
    ).componentInstance;
    component.ngOnInit();
    // El componente crea su ApiService en ngOnInit: se reemplaza el post
    post = spyOn(component['apiService'], 'post');

    component.productsCart = [
      { id: 7, quantity: 2, costo_neto: 5000, costo_imp: 950 } as ProductCart,
    ];
    component.clientForm.setValue({
      id_cliente: '76.123.456-7',
      id_medio_pago: '1',
      id_tipo_documento: '2',
      numero_documento: '123',
    });
  });

  it('no envía dos veces mientras se está guardando', () => {
    post.and.returnValue(NEVER);

    component.generarVenta();
    component.generarVenta();

    expect(post).toHaveBeenCalledTimes(1);
    expect(component.guardando).toBeTrue();
  });

  it('tras guardar vuelve al listado de recepciones y no permite reenviar', () => {
    post.and.returnValue(of({}));

    component.generarVenta();
    component.generarVenta();

    expect(post).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/inventario/recepciones']);
  });

  it('permite reintentar si el guardado falla', () => {
    post.and.returnValue(throwError(() => ({ status: 400 })));

    component.generarVenta();
    expect(component.guardando).toBeFalse();

    component.generarVenta();
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('exige elegir un proveedor', () => {
    component.clientForm.controls['id_cliente'].setValue('Buscar proveedor');

    component.generarVenta();

    expect(post).not.toHaveBeenCalled();
    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Aviso',
      'Debe seleccionar un proveedor',
      'info',
    );
  });
});
