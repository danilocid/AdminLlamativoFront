/** Producto de una orden de Mercado Libre (columna JSON `productos`) */
export interface ProductoVentaMl {
  id_ml: string;
  sku: string;
  titulo: string;
  cantidad: number;
  precio: number;
}

/** Orden de Mercado Libre dentro de una venta (`detalles_ventas_ml`) */
export interface DetalleVentaMl {
  id: number;
  id_orden_ml: string;
  venta_ml_id: number;
  productos: ProductoVentaMl[];
  monto_orden: number;
  fecha_orden_ml: string;
}

/** Venta de Mercado Libre sincronizada (`ventas_ml`); agrupa las órdenes de un envío */
export interface VentaMl {
  id: number;
  id_envio_ml: string;
  estado: string;
  comprador_nombre: string;
  comprador_email: string | null;
  monto_total: number;
  moneda: string;
  costo_envio: number | null;
  comision_ml: number | null;
  fecha_venta_ml: string;
  fecha_sync: string;
  /** Venta del sistema asociada, o null si todavía no se asocia */
  venta_id: number | null;
  observaciones: string | null;
  detalles?: DetalleVentaMl[];
}

/** Listado paginado de `GET /mercado-libre/ventas-ml` */
export interface ListadoVentasMl {
  serverResponseCode: number;
  serverResponseMessage: string;
  data: VentaMl[];
  total: number;
  totalPages: number;
}
