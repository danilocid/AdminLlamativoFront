/// <reference types="jasmine" />
import { Title } from '@angular/platform-browser';
import { of } from 'rxjs';
import { NgxSpinnerService } from 'ngx-spinner';
import { ConteoMultipleComponent } from './conteo-multiple.component';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';

describe('ConteoMultipleComponent', () => {
  let component: ConteoMultipleComponent;
  let api: jasmine.SpyObj<ApiService>;
  const producto = { id: 5, cod_interno: 'INT-5', cod_barras: '780005' };

  beforeEach(() => {
    api = jasmine.createSpyObj<ApiService>('ApiService', ['get', 'post']);
    api.get.and.returnValue(
      of({ serverResponseCode: 200, data: producto }) as any,
    );
    component = new ConteoMultipleComponent(
      jasmine.createSpyObj<Title>('Title', ['setTitle']),
      jasmine.createSpyObj<NgxSpinnerService>('NgxSpinnerService', [
        'show',
        'hide',
      ]),
      jasmine.createSpyObj<AlertService>('AlertService', ['alertBasic']),
      api,
    );
  });

  it('el mismo producto por otro código suma en la misma fila', () => {
    component.skuValue = 'INT-5';
    component.lookupSku();
    // Ya está en la lista, pero se escanea por un código que no coincide
    // localmente (p. ej. el backend lo encontró por otro campo)
    component.skuValue = 'otro-codigo';
    component.lookupSku();

    expect(component.items.length).toBe(1);
    expect(component.items[0].stockCounted).toBe(2);
  });
});
