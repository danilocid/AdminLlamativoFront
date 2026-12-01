/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AlertService } from '../services/alert.service';
import { errorInterceptor, sinAlertaGlobal } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let alertSV: jasmine.SpyObj<AlertService>;

  beforeEach(() => {
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', [
      'alertBasic',
    ]);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AlertService, useValue: alertSV },
        {
          provide: Router,
          useValue: jasmine.createSpyObj('Router', ['navigate']),
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  const responder404 = (url: string) =>
    httpMock.expectOne(url).flush(
      { serverResponseCode: 404, serverResponseMessage: 'Producto no encontrado.' },
      { status: 404, statusText: 'Not Found' },
    );

  it('muestra la alerta genérica por defecto', () => {
    http.get('/api/x').subscribe({ error: () => undefined });
    responder404('/api/x');

    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Error',
      'Recurso no encontrado',
      'error',
    );
  });

  it('no muestra alerta con sinAlertaGlobal() y deja pasar el error al componente', () => {
    let recibido: any;
    http
      .get('/api/x', { context: sinAlertaGlobal() })
      .subscribe({ error: (e) => (recibido = e) });
    responder404('/api/x');

    expect(alertSV.alertBasic).not.toHaveBeenCalled();
    expect(recibido.status).toBe(404);
    expect(recibido.error.serverResponseMessage).toBe('Producto no encontrado.');
  });

  it('muestra el mensaje del backend en errores 4xx no mapeados (400)', () => {
    http.post('/api/x', {}).subscribe({ error: () => undefined });
    httpMock.expectOne('/api/x').flush(
      {
        serverResponseCode: 400,
        serverResponseMessage:
          'Ya existe un producto con ese código interno o código de barras.',
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Error',
      'Ya existe un producto con ese código interno o código de barras.',
      'error',
    );
  });
});
