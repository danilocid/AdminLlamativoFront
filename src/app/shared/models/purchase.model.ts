import { DocumentType } from './documentType.model';
import { Entidad } from './entidad.model';

/** Tipo de compra (tabla `tipo_compra`) */
export interface PurchaseType {
  id: number;
  tipo_compra: string;
}

/** Compra (tabla `compras`), como la devuelve `GET /purchases` */
export interface Purchase {
  id: number;
  proveedor: Entidad;
  tipo_documento: DocumentType;
  documento: number;
  /** Fecha en ISO, tal como llega en el JSON */
  fecha_documento: string;
  monto_neto_documento: number;
  monto_imp_documento: number;
  costo_neto_documento: number;
  costo_imp_documento: number;
  tipo_compra: PurchaseType;
  observaciones: string;
}
