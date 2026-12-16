/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { NEVER, of, Subject, throwError } from 'rxjs';
import { Product } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { NewInventoryComponent } from './newInventory.component';

describe('NewInventoryComponent', () => {
  let component: NewInventoryComponent;
  let alertSV: jasmine.SpyObj<AlertService>;
  let api: jasmine.SpyObj<ApiService>;

  const productos = [
    { id: 7, descripcion: 'Delantal', costo_neto: 5000, costo_imp: 950 },
    { id: 9, descripcion: 'Mantel', costo_neto: 3000, costo_imp: 570 },
  ] as Product[];

  const elegir = (id: number | null) => {
    component.productForm.controls['id'].setValue(id);
    component.onChangeProduct();
  };

  beforeEach(() => {
    alertSV = jasmine.createSpyObj<AlertService>('AlertService', [
      'alertBasic',
    ]);
    api = jasmine.createSpyObj<ApiService>('ApiService', [
      'get',
      'getWithParams',
      'post',
    ]);
    api.get.and.returnValue(of({ data: [] }));
    api.getWithParams.and.returnValue(of({ data: { products: productos } }));

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [NewInventoryComponent],
      providers: [
        { provide: AlertService, useValue: alertSV },
        { provide: ApiService, useValue: api },
        {
          provide: Router,
          useValue: jasmine.createSpyObj('Router', ['navigate']),
        },
        {
          provide: NgxSpinnerService,
          useValue: jasmine.createSpyObj('NgxSpinnerService', ['show', 'hide']),
        },
      ],
    }).overrideTemplate(NewInventoryComponent, '');

    component = TestBed.createComponent(NewInventoryComponent).componentInstance;
    component.ngOnInit();
  });

  describe('agregar producto', () => {
    it('agrega el producto elegido como entrada', () => {
      elegir(7);
      component.productForm.controls['quantity'].setValue(3);
      component.addCount();

      expect(component.productsInventory).toEqual([
        jasmine.objectContaining({ id: 7, entradas: 3, salidas: 0 }),
      ]);
    });

    it('un segundo clic en Guardar no duplica el producto anterior', () => {
      elegir(7);
      component.addCount();
      component.addCount();

      expect(component.productsInventory.length).toBe(1);
      expect(alertSV.alertBasic).toHaveBeenCalledWith(
        'Aviso',
        'Debe seleccionar un producto',
        'info',
      );
    });

    it('limpia el buscador y el producto elegido tras agregar', () => {
      elegir(7);
      component.productForm.controls['type'].setValue('2');
      component.productForm.controls['quantity'].setValue(4);
      component.addCount();

      expect(component.newProduct).toBeNull();
      expect(component.productForm.value).toEqual({
        id: null,
        type: '1',
        quantity: 1,
      });
    });

    it('suma al producto que ya estaba en la lista', () => {
      elegir(7);
      component.addCount();
      elegir(7);
      component.productForm.controls['quantity'].setValue(2);
      component.addCount();

      expect(component.productsInventory).toEqual([
        jasmine.objectContaining({ id: 7, entradas: 3, salidas: 0 }),
      ]);
    });

    it('no falla si se limpia el buscador (id null)', () => {
      elegir(7);
      expect(() => elegir(null)).not.toThrow();
      expect(component.newProduct).toBeNull();

      component.addCount();
      expect(component.productsInventory.length).toBe(0);
    });

    it('rechaza cantidades no enteras o menores que 1', () => {
      for (const cantidad of [0, -2, 1.5]) {
        elegir(9);
        component.productForm.controls['quantity'].setValue(cantidad);
        component.addCount();
      }

      expect(component.productsInventory.length).toBe(0);
      expect(alertSV.alertBasic).toHaveBeenCalledTimes(3);
    });
  });

  describe('guardar ajuste', () => {
    beforeEach(() => {
      elegir(7);
      component.addCount();
    });

    it('envía el costo total: unitario por unidades', () => {
      api.post.and.returnValue(NEVER);
      component.productsInventory[0].entradas = 3;

      component.saveInventory();

      const body = api.post.calls.mostRecent().args[1] as any;
      expect(body.costo_neto).toBe(5000 * 3);
      expect(body.costo_imp).toBe(950 * 3);
    });

    it('no envía dos veces mientras se está guardando', () => {
      api.post.and.returnValue(NEVER);

      component.saveInventory();
      component.saveInventory();

      expect(api.post).toHaveBeenCalledTimes(1);
      expect(component.guardando).toBeTrue();
    });

    it('sigue bloqueado tras guardar bien, hasta recargar', () => {
      jasmine.clock().install();
      try {
        api.post.and.returnValue(of({ status: 201 }));

        component.saveInventory();
        component.saveInventory();

        expect(api.post).toHaveBeenCalledTimes(1);
        expect(component.guardando).toBeTrue();
      } finally {
        // No se avanza el reloj: así no se ejecuta window.location.reload()
        jasmine.clock().uninstall();
      }
    });

    it('permite reintentar si el guardado falla', () => {
      const respuesta = new Subject<unknown>();
      api.post.and.returnValue(respuesta);
      component.saveInventory();
      respuesta.error({ status: 400, error: { message: 'Stock' } });

      expect(component.guardando).toBeFalse();

      api.post.and.returnValue(throwError(() => ({ status: 500 })));
      component.saveInventory();
      expect(api.post).toHaveBeenCalledTimes(2);
    });
  });
});
