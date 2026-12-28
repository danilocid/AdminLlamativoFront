/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { ProductCart } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import { FinalizaVentaComponent } from './finaliza-venta.component';

describe('FinalizaVentaComponent', () => {
  let component: FinalizaVentaComponent;
  let http: HttpTestingController;
  let alertSV: jasmine.SpyObj<AlertService>;
  let router: jasmine.SpyObj<Router>;

  const carrito = [
    {
      id: 1,
      costo_neto: 1000,
      costo_imp: 190,
      venta_neto: 2000,
      venta_imp: 380,
      stock: 10,
      quantity: 2,
    },
  ] as ProductCart[];

  /** Responde las 3 peticiones que hace `loadData()` al iniciar */
  const responderCargaInicial = () => {
    http.expectOne(ApiRequest.getEntities + '?t=c').flush({
      serverResponseCode: 200,
      serverResponseMessage: 'ok',
      data: { entities: [{ rut: '11111111-1', nombre: 'Cliente' }] },
    });
    http.expectOne(ApiRequest.getTipoDocumento).flush({
      serverResponseCode: 200,
      serverResponseMessage: 'ok',
      data: [
        { id: 1, tipo: 'Boleta' },
        { id: 2, tipo: 'Factura' },
      ],
      lastDocumentType: [{ documentType: 1, lastDocument: 120 }],
    });
    http.expectOne(ApiRequest.getMedioPago).flush({
      serverResponseCode: 200,
      serverResponseMessage: 'ok',
      data: [{ id: 1, medio_de_pago: 'Efectivo' }],
    });
  };

  beforeEach(() => {
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', [
      'alertBasic',
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [FinalizaVentaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AlertService, useValue: alertSV },
        { provide: Router, useValue: router },
        {
          provide: NgxSpinnerService,
          useValue: jasmine.createSpyObj('NgxSpinnerService', ['show', 'hide']),
        },
        { provide: NgbModal, useValue: jasmine.createSpyObj('NgbModal', ['open']) },
      ],
    })
      // La lógica no depende del template (ng-select, spinner, etc.)
      .overrideTemplate(FinalizaVentaComponent, '');

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(FinalizaVentaComponent);
    component = fixture.componentInstance;
    component.productsCart = carrito;
    fixture.detectChanges();
    responderCargaInicial();
  });

  afterEach(() => http.verify());

  it('carga clientes, medios de pago y tipos de documento con su último folio', () => {
    expect(component.clients.length).toBe(1);
    expect(component.medioDePago.length).toBe(1);
    expect(component.documentTypes).toEqual([
      { id: 1, tipo: 'Boleta', lastEmited: 120 },
      { id: 2, tipo: 'Factura', lastEmited: 0 },
    ]);
  });

  it('al elegir tipo de documento sugiere el folio siguiente', () => {
    component.clientForm.patchValue({ id_tipo_documento: '1' });
    component.changeDocumentType();

    expect(component.clientForm.value.numero_documento).toBe(121);
  });

  it('no envía la venta si falta el cliente', () => {
    component.clientForm.patchValue({
      id_medio_pago: 1,
      id_tipo_documento: 1,
    });

    component.generarVenta();

    http.expectNone(ApiRequest.getSales);
    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Aviso',
      'Debe seleccionar un cliente',
      'info',
    );
  });

  it('envía la venta y vuelve al listado', () => {
    component.clientForm.patchValue({
      id_cliente: '11111111-1',
      id_medio_pago: 1,
      id_tipo_documento: '1',
      numero_documento: 121,
    });
    component.extraCosts = [{ id: 3, value: 2500, name: 'Envío' }];

    component.generarVenta();

    const req = http.expectOne(ApiRequest.getSales);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(
      jasmine.objectContaining({
        cliente: '11111111-1',
        medio_pago: 1,
        tipo_documento: 1,
        documento: 121,
        monto_neto: 4000,
        monto_imp: 760,
        costo_neto: 2000,
        costo_imp: 380,
        extraCosts: [{ id: 3, value: 2500 }],
      }),
    );

    req.flush({
      serverResponseCode: 201,
      serverResponseMessage: 'ok',
      data: { id: 50, collectionAccount: 'Efectivo' },
    });

    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Aviso',
      'Venta generada correctamente. Cobro registrado en Efectivo.',
      'success',
    );

    expect(router.navigate).toHaveBeenCalledWith(['/ventas']);
  });

  it('puede dejar la venta pendiente de pago', () => {
    component.clientForm.patchValue({
      id_cliente: '11111111-1',
      id_medio_pago: 1,
      id_tipo_documento: 1,
      pendiente_pago: true,
    });

    component.generarVenta();

    const req = http.expectOne(ApiRequest.getSales);
    expect(req.request.body.pendiente_pago).toBeTrue();
    req.flush({
      serverResponseCode: 201,
      serverResponseMessage: 'ok',
      data: { id: 50, collectionAccount: null },
    });
    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Aviso',
      jasmine.stringContaining('pendiente de pago'),
      'success',
    );
  });

  it('muestra el motivo que devuelve el backend si la venta falla', () => {
    component.clientForm.patchValue({
      id_cliente: '11111111-1',
      id_medio_pago: 1,
      id_tipo_documento: 1,
    });

    component.generarVenta();

    http.expectOne(ApiRequest.getSales).flush(
      {
        serverResponseCode: 404,
        serverResponseMessage: 'Producto no encontrado, sin stock o deprecado.',
      },
      { status: 404, statusText: 'Not Found' },
    );

    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Error al generar la venta',
      'Producto no encontrado, sin stock o deprecado.',
      'error',
    );
    expect(router.navigate).not.toHaveBeenCalled();
  });

  describe('modal de costos extra', () => {
    const abrirModalQue = (result: Promise<unknown>) => {
      const modal = TestBed.inject(NgbModal) as jasmine.SpyObj<NgbModal>;
      modal.open.and.returnValue({ componentInstance: {}, result } as any);
      component.showExtraSalesCostModal();
    };

    it('guarda los costos que devuelve el modal', async () => {
      const costos = [{ id: 1, value: 500 }] as any;
      abrirModalQue(Promise.resolve(costos));
      await Promise.resolve();

      expect(component.extraCosts).toEqual(costos);
    });

    it('al cerrarlo con la X conserva el carrito y los costos cargados (no recarga)', async () => {
      const costos = [{ id: 1, value: 500 }] as any;
      component.extraCosts = costos;
      // Si se recargara la página, Karma se cortaría aquí
      abrirModalQue(Promise.reject('cerrado con la X'));
      await new Promise((resolve) => setTimeout(resolve));

      expect(component.extraCosts).toBe(costos);
      expect(component.productsCart).toBe(carrito);
    });
  });
});

