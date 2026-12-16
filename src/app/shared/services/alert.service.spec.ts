/// <reference types="jasmine" />
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AlertService } from './alert.service';

describe('AlertService', () => {
  let modal: jasmine.SpyObj<NgbModal>;
  let service: AlertService;
  let cerrar: Array<() => void>;

  beforeEach(() => {
    cerrar = [];
    modal = jasmine.createSpyObj<NgbModal>('NgbModal', ['open']);
    modal.open.and.callFake(() => {
      let resolver!: (v: unknown) => void;
      const result = new Promise((r) => (resolver = r));
      cerrar.push(() => resolver(true));
      return { componentInstance: {}, result } as any;
    });
    service = new AlertService(modal);
  });

  it('un segundo error con uno abierto reemplaza el texto, sin abrir otro modal', () => {
    service.alertBasic('Error', 'Recurso no encontrado', 'error');
    service.alertBasic('Error', 'No se pudo cargar la venta', 'error');

    expect(modal.open).toHaveBeenCalledTimes(1);
    const instancia = modal.open.calls.mostRecent().returnValue
      .componentInstance;
    expect(instancia.data.message).toBe('No se pudo cargar la venta');
  });

  it('cerrado el error, el siguiente abre un modal nuevo', async () => {
    const primero = service.alertBasic('Error', 'uno', 'error');
    cerrar[0]();
    await primero;

    service.alertBasic('Error', 'dos', 'error');

    expect(modal.open).toHaveBeenCalledTimes(2);
  });

  it('las alertas que no son de error se abren normalmente', () => {
    service.alertBasic('Error', 'uno', 'error');
    service.alertBasic('Listo', 'guardado', 'success');

    expect(modal.open).toHaveBeenCalledTimes(2);
  });
});
