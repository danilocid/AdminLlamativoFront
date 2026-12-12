/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { NgxSpinnerService } from 'ngx-spinner';
import { Product, ProductCart } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ProductoComponent } from './producto.component';

describe('ProductoComponent', () => {
  let component: ProductoComponent;
  let alertSV: jasmine.SpyObj<AlertService>;
  let emitidos: ProductCart[];

  const producto = {
    id: 7,
    descripcion: 'Delantal',
    costo_neto: 5000,
    costo_imp: 950,
    venta_neto: 10000,
    venta_imp: 1900,
    stock: 3,
  } as Product;

  /** Crea el componente con el tipo indicado y el producto ya elegido */
  const crear = (type: 'venta' | 'compra') => {
    const fixture = TestBed.createComponent(ProductoComponent);
    component = fixture.componentInstance;
    component.type = type;
    // No se piden artículos al backend: se cargan a mano
    spyOn(component, 'getProducts');
    component.ngOnInit();
    component.products = [producto];
    emitidos = [];
    component.productChange.subscribe((p) => emitidos.push(p));

    component.productForm.controls['id'].setValue(7);
    component.onChangeProduct();
  };

  beforeEach(() => {
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', [
      'alertBasic',
    ]);

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [ProductoComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AlertService, useValue: alertSV },
        {
          provide: NgxSpinnerService,
          useValue: jasmine.createSpyObj('NgxSpinnerService', ['show', 'hide']),
        },
      ],
    }).overrideTemplate(ProductoComponent, '');
  });

  describe('venta', () => {
    beforeEach(() => crear('venta'));

    it('propone el precio con IVA del producto al elegirlo', () => {
      expect(component.productForm.value.price).toBe(11900);
    });

    it('separa el precio con IVA en neto e impuesto correctamente', () => {
      component.productForm.controls['price'].setValue(11900);
      component.addProduct();

      expect(emitidos.length).toBe(1);
      expect(emitidos[0].venta_neto).toBe(10000);
      expect(emitidos[0].venta_imp).toBe(1900);
    });

    it('envía pesos enteros para un precio que no es múltiplo de 1,19', () => {
      component.productForm.controls['price'].setValue(999);
      component.addProduct();

      expect(emitidos[0].venta_neto).toBe(839);
      expect(emitidos[0].venta_imp).toBe(160);
    });

    it('limita la cantidad al stock disponible', () => {
      component.productForm.controls['quantity'].setValue(10);
      component.addProduct();

      expect(emitidos[0].quantity).toBe(3);
    });

    for (const cantidad of [-2, 0, 1.5, null]) {
      it(`no agrega el producto con cantidad ${cantidad}`, () => {
        component.productForm.controls['quantity'].setValue(cantidad);
        component.addProduct();

        expect(emitidos.length).toBe(0);
        expect(alertSV.alertBasic).toHaveBeenCalled();
      });
    }

    it('no agrega el producto con precio negativo', () => {
      component.productForm.controls['price'].setValue(-100);
      component.addProduct();

      expect(emitidos.length).toBe(0);
    });

    it('limpia el producto elegido después de agregarlo', () => {
      component.addProduct();
      // Un segundo "Agregar" sin elegir otro producto no hace nada
      component.addProduct();

      expect(emitidos.length).toBe(1);
      expect(component.productForm.value.id).toBeNull();
    });

    it('no deja un producto elegido cuando se limpia el selector', () => {
      component.productForm.controls['id'].setValue(null);
      component.onChangeProduct();
      component.addProduct();

      expect(emitidos.length).toBe(0);
    });
  });

  describe('compra', () => {
    beforeEach(() => crear('compra'));

    it('separa el costo con IVA en neto e impuesto, sin limitar por stock', () => {
      component.productForm.controls['price'].setValue(5950);
      component.productForm.controls['quantity'].setValue(10);
      component.addProduct();

      expect(emitidos[0].costo_neto).toBe(5000);
      expect(emitidos[0].costo_imp).toBe(950);
      expect(emitidos[0].quantity).toBe(10);
    });
  });
});
