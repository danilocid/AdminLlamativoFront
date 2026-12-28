import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { of } from 'rxjs';
import { ApiRequest } from 'src/app/shared/constants';
import { Receivable, todayAsString } from 'src/app/shared/models';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ReceivablesComponent } from './receivables.component';

describe('ReceivablesComponent', () => {
  const sale: Receivable = {
    id: 560,
    client: 'Juana',
    document: 'Boleta 700',
    date: '2026-12-26',
    total: 23800,
    accountId: 1,
  };
  let api: jasmine.SpyObj<ApiService>;
  let alertSV: jasmine.SpyObj<AlertService>;
  let component: ReceivablesComponent;

  beforeEach(() => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['get', 'getWithParams', 'post']);
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', ['alertBasic']);
    api.get.and.returnValue(of({ data: { total: 23800, sales: [sale] } }) as any);
    api.getWithParams.and.returnValue(of({ data: [] }) as any);
    api.post.and.returnValue(of({ data: { id: 9 }, serverResponseMessage: 'ok' }) as any);
    component = new ReceivablesComponent(
      jasmine.createSpyObj<Title>('Title', ['setTitle']),
      api,
      jasmine.createSpyObj<NgxSpinnerService>('NgxSpinnerService', ['show', 'hide']),
      alertSV,
    );
    component.ngOnInit();
  });

  it('propone la cuenta del medio de pago y registra el pago', () => {
    component.open(sale);
    api.get.calls.reset();

    component.save();

    expect(api.post).toHaveBeenCalledWith(
      `${ApiRequest.financeReceivables}/560/payment`,
      { cuenta_id: 1, fecha: todayAsString() },
    );
    expect(component.sale).toBeNull();
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('no envía con una fecha futura', () => {
    component.open(sale);
    component.form.fecha = '2999-01-01';
    component.save();
    expect(api.post).not.toHaveBeenCalled();
    expect(alertSV.alertBasic).toHaveBeenCalledWith(
      'Atención',
      'La fecha del pago no puede ser futura.',
      'warning',
    );
  });

  it('no envía sin cuenta', () => {
    component.open({ ...sale, accountId: null });
    component.save();
    expect(api.post).not.toHaveBeenCalled();
    expect(alertSV.alertBasic).toHaveBeenCalled();
  });
});
