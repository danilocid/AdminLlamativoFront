/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { ProductCart } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import { CrearComponent } from './crear.component';

describe('CrearComponent (carrito de venta)', () => {
  let component: CrearComponent;
  let alertSV: jasmine.SpyObj<AlertService>;

  const producto = (cambios: Partial<ProductCart>): ProductCart =>
    ({
      id: 1,
      venta_neto: 1000,
      venta_imp: 190,
      stock: 5,
      quantity: 1,
      ...cambios,
    }) as ProductCart;

  beforeEach(() => {
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', [
      'alertBasic',
      'verificationAlertWithFunction',
    ]);

    TestBed.configureTestingModule({
      declarations: [CrearComponent],
      providers: [{ provide: AlertService, useValue: alertSV }],
    }).overrideTemplate(CrearComponent, '');

    component = TestBed.createComponent(CrearComponent).componentInstance;
  });

  it('recalcula el total al agregar y quitar productos', () => {
    component.addProduct(producto({ id: 1, quantity: 2 }));
    component.addProduct(producto({ id: 2, venta_neto: 500, venta_imp: 95 }));

    expect(component.total).toBe(2 * 1190 + 595);

    component.removeProduct(producto({ id: 1 }));

    expect(component.total).toBe(595);
    expect(component.productsCart.map((p) => p.id)).toEqual([2]);
  });

  it('no deja pasar al pago con el carrito vacío', () => {
    component.changeFunctionalityToPayment();

    expect(component.sidePanel).toBe('Productos');
    expect(component.canSell()).toBeFalse();
    expect(alertSV.alertBasic).toHaveBeenCalled();
  });

  it('pasa al pago cuando hay productos', () => {
    component.addProduct(producto({}));
    component.changeFunctionalityToPayment();

    expect(component.sidePanel).toBe('Pago');
    expect(component.canSell()).toBeTrue();
  });
});
