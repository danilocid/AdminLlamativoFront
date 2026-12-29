import { environment } from 'src/environments/environment';
import { ApiResponse } from './models/api-response.model';
export const ApiRequest = {
  postLogin: environment.urlBackend + 'auth/login',
  //articulos
  getArticulos: environment.urlBackend + 'products',

  getMovimientosArticulosById: environment.urlBackend + 'products-movements/',

  //movimientos
  getMovimientos: environment.urlBackend + 'products-movements/types',

  //inventario
  getAllInventory: environment.urlBackend + 'inventories',
  getRandomCount: environment.urlBackend + 'inventories/random-count',
  postRandomCount: environment.urlBackend + 'inventories/random-count',
  getInventarioReporte: environment.urlBackend + 'inventories/report',
  lookupSku: environment.urlBackend + 'inventories/lookup-sku',
  postBulkCount: environment.urlBackend + 'inventories/bulk-count',

  //entities
  getEntities: environment.urlBackend + 'entities',

  //utils
  getComunasByIdRegion: environment.urlBackend + 'entities/communes/',
  getRegiones: environment.urlBackend + 'entities/regions',
  getTipoDocumento: environment.urlBackend + 'common/document-types',
  getMedioPago: environment.urlBackend + 'common/payment-methods',

  //sales
  getSales: environment.urlBackend + 'sales',
  getExtraCosts: environment.urlBackend + 'sales/extra-costs',
  getLastExtraCostsByProduct: environment.urlBackend + 'sales/extra-costs/last/',

  //reports
  dashboardReport: environment.urlBackend + 'products/inventory',
  getReporteMensual: environment.urlBackend + 'reports/monthly-sales',
  getAnnualReport: environment.urlBackend + 'reports/annual',
  getTipoDatosReportes: environment.urlBackend + 'reports/data-types',

  getReportData: environment.urlBackend + 'reports/data',

  //recepciones
  getRecepciones: environment.urlBackend + 'receptions',
  getRecepcionesReporte: environment.urlBackend + 'receptions/report',

  //compras
  getComprasFromDb: environment.urlBackend + 'purchases',
  getComprasFromApi: environment.urlBackend + 'purchases/api',
  getComprasTipo: environment.urlBackend + 'purchases/types',
  getComprasReporte: environment.urlBackend + 'purchases/report',
  updateCompra: environment.urlBackend + 'purchases/edit',
  createCompra: environment.urlBackend + 'purchases/create',
  getProveedores: environment.urlBackend + 'entities/providers',

  // notificaciones
  getNotificaciones: environment.urlBackend + 'notifications',
  markAsReaded: environment.urlBackend + 'notifications/readed',

  // configuraciones
  getSettings: environment.urlBackend + 'settings',
  updateSetting: environment.urlBackend + 'settings/',
  testTelegram: environment.urlBackend + 'settings/telegram/test',

  // impresión con QZ Tray (firma de solicitudes)
  qzCertificado: environment.urlBackend + 'print/certificate',
  qzFirmar: environment.urlBackend + 'print/sign',

  // Mercado Libre
  syncSalesMl: environment.urlBackend + 'mercado-libre/sync-sales',
  getVentasMl: environment.urlBackend + 'mercado-libre/ventas-ml',
  getVentaMlById: environment.urlBackend + 'mercado-libre/ventas-ml',
  asociarVentaMl: environment.urlBackend + 'mercado-libre/ventas-ml/asociar',
  vincularVentaExistente: environment.urlBackend + 'mercado-libre/ventas-ml/vincular',

  // finanzas (finances)
  financeAccounts: environment.urlBackend + 'finances/accounts',
  financeCategories: environment.urlBackend + 'finances/categories',
  financeMovements: environment.urlBackend + 'finances/movements',
  financeReceivables: environment.urlBackend + 'finances/receivables',
  financeMlReleases: environment.urlBackend + 'finances/ml-releases',
  financePaymentMethods: environment.urlBackend + 'finances/payment-methods',
  financeSummary: environment.urlBackend + 'finances/summary',
};
/** @deprecated Usar `ApiResponse<T>` de `shared/models` (mismo formato, con `data` tipado) */
export type ServerResponse<T = unknown> = ApiResponse<T>;
