/// <reference types="jasmine" />
import { ProductCart } from 'src/app/shared/models/product.model';
import {
  agregarAlCarrito,
  calcularTotalCarrito,
  construirVentaPayload,
  esCantidadValida,
  quitarDelCarrito,
  separarIva,
} from './venta.utils';

/** Producto de carrito con valores por defecto, sobreescribibles */
const producto = (cambios: Partial<ProductCart> = {}): ProductCart =>
  ({
    id: 1,
    cod_interno: 'INT-1',
    cod_barras: '780000000001',
    descripcion: 'Producto 1',
    costo_neto: 1000,
    costo_imp: 190,
    venta_neto: 2000,
    venta_imp: 380,
    stock: 10,
    stock_critico: 1,
    activo: 1,
    created_at: new Date(),
    updated_at: new Date(),
    quantity: 1,
    ...cambios,
  }) as ProductCart;

describe('venta.utils', () => {
  describe('agregarAlCarrito', () => {
    it('agrega un producto nuevo con su cantidad', () => {
      const carrito = agregarAlCarrito([], producto({ quantity: 3 }));

      expect(carrito.length).toBe(1);
      expect(carrito[0].quantity).toBe(3);
    });

    it('topa la cantidad de un producto nuevo al stock', () => {
      const carrito = agregarAlCarrito(
        [],
        producto({ quantity: 15, stock: 10 }),
      );

      expect(carrito[0].quantity).toBe(10);
    });

    it('suma la cantidad si el producto ya estaba en el carrito', () => {
      const inicial = [producto({ quantity: 2 })];
      const carrito = agregarAlCarrito(inicial, producto({ quantity: 3 }));

      expect(carrito.length).toBe(1);
      expect(carrito[0].quantity).toBe(5);
    });

    it('no supera el stock al sumar cantidades', () => {
      const inicial = [producto({ quantity: 8, stock: 10 })];
      const carrito = agregarAlCarrito(
        inicial,
        producto({ quantity: 5, stock: 10 }),
      );

      expect(carrito[0].quantity).toBe(10);
    });

    it('identifica el producto aunque el id llegue como string', () => {
      const inicial = [producto({ id: 7 })];
      const carrito = agregarAlCarrito(inicial, producto({
        id: '7' as unknown as number,
      }));

      expect(carrito.length).toBe(1);
      expect(carrito[0].quantity).toBe(2);
    });

    it('no modifica el carrito original', () => {
      const inicial = [producto({ quantity: 2 })];
      agregarAlCarrito(inicial, producto({ quantity: 3 }));

      expect(inicial[0].quantity).toBe(2);
    });
  });

  describe('quitarDelCarrito', () => {
    it('quita solo el producto indicado', () => {
      const carrito = quitarDelCarrito(
        [producto({ id: 1 }), producto({ id: 2 })],
        producto({ id: 1 }),
      );

      expect(carrito.map((p) => p.id)).toEqual([2]);
    });
  });

  describe('calcularTotalCarrito', () => {
    it('suma (neto + impuesto) * cantidad de cada producto', () => {
      const total = calcularTotalCarrito([
        producto({ venta_neto: 1000, venta_imp: 190, quantity: 2 }),
        producto({ id: 2, venta_neto: 500, venta_imp: 95, quantity: 1 }),
      ]);

      expect(total).toBe(2 * 1190 + 595);
    });

    it('devuelve 0 con el carrito vacío', () => {
      expect(calcularTotalCarrito([])).toBe(0);
    });
  });

  describe('construirVentaPayload', () => {
    const form = {
      id_cliente: '11111111-1',
      id_medio_pago: '2',
      id_tipo_documento: '3',
      numero_documento: '125',
    };

    it('arma el cuerpo de POST /sales con montos y costos totales', () => {
      const payload = construirVentaPayload(
        form,
        [
          producto({ quantity: 2 }),
          producto({
            id: 2,
            costo_neto: 300,
            costo_imp: 57,
            venta_neto: 600,
            venta_imp: 114,
            quantity: 3,
          }),
        ],
        [],
      );

      expect(payload).toEqual({
        cliente: '11111111-1',
        medio_pago: 2,
        pendiente_pago: false,
        tipo_documento: 3,
        documento: 125,
        productos: [
          {
            articulo: 1,
            cantidad: 2,
            precio_neto: 2000,
            precio_imp: 380,
            costo_neto: 1000,
            costo_imp: 190,
          },
          {
            articulo: 2,
            cantidad: 3,
            precio_neto: 600,
            precio_imp: 114,
            costo_neto: 300,
            costo_imp: 57,
          },
        ],
        monto_neto: 2 * 2000 + 3 * 600,
        monto_imp: 2 * 380 + 3 * 114,
        costo_neto: 2 * 1000 + 3 * 300,
        costo_imp: 2 * 190 + 3 * 57,
        extraCosts: [],
      });
    });

    it('envía solo id y value de los costos extra (sin el nombre)', () => {
      const payload = construirVentaPayload(form, [producto()], [
        { id: 4, value: 3500, name: 'Envío' },
      ]);

      expect(payload.extraCosts).toEqual([{ id: 4, value: 3500 }]);
    });
  });

  describe('separarIva', () => {
    it('separa un precio con IVA en neto + 19% de impuesto', () => {
      expect(separarIva(11900)).toEqual({ neto: 10000, impuesto: 1900 });
      expect(separarIva(2380)).toEqual({ neto: 2000, impuesto: 380 });
    });

    it('devuelve pesos enteros que suman exactamente el precio', () => {
      for (const precio of [999, 1, 25990, 13457, 100001]) {
        const { neto, impuesto } = separarIva(precio);
        expect(Number.isInteger(neto)).toBeTrue();
        expect(Number.isInteger(impuesto)).toBeTrue();
        expect(neto + impuesto).toBe(precio);
      }
    });

    it('redondea el neto al peso más cercano', () => {
      // 999 / 1,19 = 839,49...
      expect(separarIva(999)).toEqual({ neto: 839, impuesto: 160 });
    });

    it('redondea un precio con decimales antes de separar', () => {
      expect(separarIva(11899.6)).toEqual({ neto: 10000, impuesto: 1900 });
    });

    it('devuelve ceros para un precio 0', () => {
      expect(separarIva(0)).toEqual({ neto: 0, impuesto: 0 });
    });
  });

  describe('esCantidadValida', () => {
    it('acepta enteros desde 1', () => {
      expect(esCantidadValida(1)).toBeTrue();
      expect(esCantidadValida(25)).toBeTrue();
    });

    it('rechaza cero, negativos, decimales y valores no numéricos', () => {
      for (const valor of [0, -2, 1.5, null, undefined, '3', NaN]) {
        expect(esCantidadValida(valor)).withContext(String(valor)).toBeFalse();
      }
    });
  });
});
