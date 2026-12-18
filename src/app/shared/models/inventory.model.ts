import { Product } from './product.model';

export interface Inventory {
  id: number;
  costo_neto: number;
  costo_imp: number;
  entradas: number;
  salidas: number;
  observaciones: string;
  tipo_movimiento: string;
  name: string;
  createdAt: string;
}

export interface MovementType {
  id: number;
  tipo_movimiento: string;
}

/** Movimiento de stock de un artículo (`detalle_movimientos_articulos`) */
export interface ProductMovement {
  id: number;
  movimiento: MovementType;
  id_movimiento: number;
  cantidad: number;
  user_id: number;
  createdAt: string;
}

export interface InventoryDetail {
  id: number;
  costo_neto: number;
  costo_imp: number;
  entradas: number;
  salidas: number;
  producto: Product;
}
