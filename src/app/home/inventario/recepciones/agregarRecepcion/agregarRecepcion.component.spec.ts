/// <reference types="jasmine" />
import { Title } from '@angular/platform-browser';
import { AgregarRecepcionComponent } from './agregarRecepcion.component';
import { AlertService } from 'src/app/shared/services/alert.service';

describe('AgregarRecepcionComponent', () => {
  let component: AgregarRecepcionComponent;
  const producto = (cambios: any = {}) =>
    ({ id: 7, quantity: 2, costo_neto: 1000, costo_imp: 190, ...cambios }) as any;

  beforeEach(() => {
    component = new AgregarRecepcionComponent(
      jasmine.createSpyObj<Title>('Title', ['setTitle']),
      jasmine.createSpyObj<AlertService>('AlertService', ['alertBasic']),
    );
  });

  it('agregar el mismo producto suma cantidades en una sola línea', () => {
    component.addProduct(producto());
    component.addProduct(producto({ quantity: 3 }));

    expect(component.productsCart.length).toBe(1);
    expect(component.productsCart[0].quantity).toBe(5);
    expect(component.total).toBe(1190 * 5);
  });

  it('usa el último costo ingresado', () => {
    component.addProduct(producto());
    component.addProduct(producto({ quantity: 1, costo_neto: 1200, costo_imp: 228 }));

    expect(component.productsCart[0].costo_neto).toBe(1200);
    expect(component.total).toBe(1428 * 3);
  });

  it('productos distintos quedan en líneas distintas', () => {
    component.addProduct(producto());
    component.addProduct(producto({ id: 8 }));

    expect(component.productsCart.length).toBe(2);
  });
});
