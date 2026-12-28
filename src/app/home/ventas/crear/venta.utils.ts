import { ProductCart } from 'src/app/shared/models/product.model';

/** Costo extra elegido en `ExtraSalesCostModalComponent` */
export interface CostoExtraVenta {
  id: number;
  value: number;
  /** Nombre para mostrar en el resumen (no se envía al backend) */
  name?: string;
}

/** Datos del formulario de `FinalizaVentaComponent` */
export interface DatosVentaForm {
  id_cliente: string;
  id_medio_pago: number | string;
  id_tipo_documento: number | string;
  numero_documento: number | string;
  pendiente_pago?: boolean;
}

/** Línea de detalle que espera `POST /sales` (`productos`) */
export interface DetalleVentaPayload {
  articulo: number;
  cantidad: number;
  precio_neto: number;
  precio_imp: number;
  costo_neto: number;
  costo_imp: number;
}

/** Cuerpo de `POST /sales` (`CreateSaleDto` del backend) */
export interface CrearVentaPayload {
  cliente: string;
  medio_pago: number;
  /** true: el cliente paga después y no se registra el cobro */
  pendiente_pago: boolean;
  tipo_documento: number;
  documento: number;
  productos: DetalleVentaPayload[];
  monto_neto: number;
  monto_imp: number;
  costo_neto: number;
  costo_imp: number;
  extraCosts: CostoExtraVenta[];
}

/** Tasa de IVA en Chile */
export const TASA_IVA = 0.19;

/**
 * Separa un precio con IVA incluido en neto e impuesto, en pesos enteros.
 * El neto es `precio / 1,19` redondeado y el impuesto es la diferencia, así
 * que siempre suman exactamente el precio. Ej.: 11.900 → 10.000 + 1.900.
 */
export function separarIva(precioConIva: number): {
  neto: number;
  impuesto: number;
} {
  const total = Math.round(precioConIva);
  const neto = Math.round(total / (1 + TASA_IVA));
  return { neto, impuesto: total - neto };
}

/** Cantidad válida para agregar al carrito: entero de al menos 1 */
export function esCantidadValida(cantidad: unknown): cantidad is number {
  return Number.isInteger(cantidad) && (cantidad as number) >= 1;
}

/** Total con impuesto del carrito: suma de (neto + impuesto) * cantidad */
export function calcularTotalCarrito(carrito: ProductCart[]): number {
  return carrito.reduce(
    (total, p) => total + (p.venta_neto + p.venta_imp) * p.quantity,
    0,
  );
}

/**
 * Agrega un producto al carrito sin superar su stock.
 * Si ya estaba, suma la cantidad (topada al stock). Devuelve un carrito nuevo.
 */
export function agregarAlCarrito(
  carrito: ProductCart[],
  producto: ProductCart,
): ProductCart[] {
  const existente = carrito.find(
    (p) => p.id.toString() === producto.id.toString(),
  );

  if (!existente) {
    return [
      ...carrito,
      { ...producto, quantity: Math.min(producto.quantity, producto.stock) },
    ];
  }

  return carrito.map((p) =>
    p === existente
      ? {
          ...p,
          quantity: Math.min(p.quantity + producto.quantity, producto.stock),
        }
      : p,
  );
}

/** Quita un producto del carrito. Devuelve un carrito nuevo. */
export function quitarDelCarrito(
  carrito: ProductCart[],
  producto: ProductCart,
): ProductCart[] {
  return carrito.filter((p) => p.id.toString() !== producto.id.toString());
}

/** Arma el cuerpo de `POST /sales` a partir del formulario, el carrito y los costos extra */
export function construirVentaPayload(
  form: DatosVentaForm,
  carrito: ProductCart[],
  costosExtra: CostoExtraVenta[],
): CrearVentaPayload {
  let monto_neto = 0;
  let monto_imp = 0;
  let costo_neto = 0;
  let costo_imp = 0;

  for (const p of carrito) {
    monto_neto += p.venta_neto * p.quantity;
    monto_imp += p.venta_imp * p.quantity;
    costo_neto += p.costo_neto * p.quantity;
    costo_imp += p.costo_imp * p.quantity;
  }

  return {
    cliente: form.id_cliente,
    medio_pago: +form.id_medio_pago,
    pendiente_pago: !!form.pendiente_pago,
    tipo_documento: +form.id_tipo_documento,
    documento: +form.numero_documento,
    productos: carrito.map((p) => ({
      articulo: p.id,
      cantidad: p.quantity,
      precio_neto: p.venta_neto,
      precio_imp: p.venta_imp,
      costo_neto: p.costo_neto,
      costo_imp: p.costo_imp,
    })),
    monto_neto,
    monto_imp,
    costo_neto,
    costo_imp,
    extraCosts: costosExtra.map(({ id, value }) => ({ id, value })),
  };
}
