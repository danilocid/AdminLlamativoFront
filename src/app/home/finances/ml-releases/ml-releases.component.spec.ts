import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { of } from 'rxjs';
import { ApiRequest } from 'src/app/shared/constants';
import { PendingMlRelease, todayAsString } from 'src/app/shared/models';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { MlReleasesComponent } from './ml-releases.component';

describe('MlReleasesComponent', () => {
  const sale: PendingMlRelease = {
    id: 29,
    shipmentId: 'SIM-0001',
    buyer: 'Cliente',
    date: '2026-12-21',
    total: 23990,
    commission: 4078,
    shipping: 3400,
    expected: 16512,
  };
  let api: jasmine.SpyObj<ApiService>;
  let alertSV: jasmine.SpyObj<AlertService>;
  let component: MlReleasesComponent;

  beforeEach(() => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['getWithParams', 'post']);
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', ['alertBasic']);
    api.getWithParams.and.callFake(((url: string) =>
      of({
        data: url.endsWith('/pending')
          ? { accountId: 2, since: '2026-12-01', totalExpected: 16512, sales: [sale] }
          : [],
      })) as any);
    api.post.and.returnValue(of({ data: { id: 7 }, serverResponseMessage: 'ok' }) as any);
    component = new MlReleasesComponent(
      jasmine.createSpyObj<Title>('Title', ['setTitle']),
      api,
      jasmine.createSpyObj<NgxSpinnerService>('NgxSpinnerService', ['show', 'hide']),
      alertSV,
    );
    component.ngOnInit();
  });

  it('propone la cuenta, la fecha de hoy y el monto estimado', () => {
    component.open(sale);
    expect(component.form).toEqual({
      cuenta_id: 2,
      fecha: todayAsString(),
      monto: 16512,
    });
  });

  it('registra el monto corregido, cierra y recarga la lista', () => {
    component.open(sale);
    component.form = { cuenta_id: 2, fecha: '2026-12-22', monto: 16000 };
    api.getWithParams.calls.reset();

    component.save();

    expect(api.post).toHaveBeenCalledWith(ApiRequest.financeMlReleases, {
      venta_ml_id: 29,
      cuenta_id: 2,
      fecha: '2026-12-22',
      monto: 16000,
    });
    expect(component.sale).toBeNull();
    expect(api.getWithParams).toHaveBeenCalledTimes(1);
  });

  it('no envía con una fecha futura', () => {
    component.open(sale);
    component.form.fecha = '2999-01-01';
    component.save();
    expect(api.post).not.toHaveBeenCalled();
    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Atención',
      'La fecha de la liberación no puede ser futura.',
      'warning',
    );
  });

  it('no envía sin un monto válido', () => {
    component.open({ ...sale, expected: 0 });
    component.save();
    expect(api.post).not.toHaveBeenCalled();
    expect(alertSV.alertBasic).toHaveBeenCalled();
  });
});
