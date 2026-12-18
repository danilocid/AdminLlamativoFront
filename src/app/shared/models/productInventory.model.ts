export interface ProductInventory {
  id: number;
  costo_neto: number;
  costo_imp: number;
  entradas: number;
  salidas: number;
  descripcion: string;
}

/** Proyección de cuándo se emite la boleta objetivo (`GET /products/inventory`) */
export interface ProyeccionBoleta {
  target: number;
  current: number;
  remaining: number;
  avgDaysBetween: number | null;
  daysRemaining: number | null;
  estimatedDate: string | null;
  reached: boolean;
}

/** Resumen del inventario valorizado que muestra el dashboard */
export interface ResumenInventario {
  totalUnits: number;
  totalCost: number;
  totalSale: number;
  totalProfit: number;
  boleta: ProyeccionBoleta | null;
}
