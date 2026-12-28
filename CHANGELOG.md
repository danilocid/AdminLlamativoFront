# Changelog - Frontend

Todos los cambios notables en el frontend serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere al [Versionado Semántico](https://semver.org/lang/es/).

**Nota**: La versión se incrementa automáticamente con cada deploy mediante `pnpm version patch`.

## [Unreleased]

## [1.0.16] - 2026-12-27

### Added

- **Módulo de Finanzas** (`/finanzas`, lazy) con las pantallas Cuentas, Movimientos, Por cobrar, Por liberar, Categorías y Medios de pago
- **Ventas pendientes de pago**: casilla "Pendiente de pago" al finalizar una venta, pantalla **Por cobrar** para registrar el pago y estado de pago en el detalle de la venta
- **Por liberar**: ventas de Mercado Libre pagadas cuyo dinero todavía no llega, con el monto estimado y el registro de lo recibido
- **Resumen mensual**: saldos por cuenta e ingresos y egresos por categoría, en pantalla y en el PDF
- Selector de rango de fechas (`DateRangePickerComponent`) con accesos rápidos y dos meses a la vista
- Script `dev`

### Changed

- Al generar una venta, el aviso indica en qué cuenta quedó el cobro o si quedó pendiente de pago

### Fixed

- Los submenús del sidebar no se desplegaban al hacer clic: ahora los controla Angular
- La hora en el detalle de la venta se mostraba 3 horas adelantada

## [1.0.2] - 2026-10-27

### Added

- **Módulo de Configuraciones** (`/configuraciones`, lazy) — listado y edición de los parámetros del sistema (`settings` del backend) con campo de token oculto (ojo mostrar/ocultar) y botón **Probar Telegram** que envía un mensaje de prueba al chat configurado
- Ítem **Configuraciones** en el sidebar, endpoint `settings` en `shared/constants.ts` y modelo `Setting` en `shared/models`

## [1.0.1] - 2026-10-24

### Added

- **Columna ID en el listado de Ventas de Mercado Libre**: nueva primera columna con el ID interno de la venta ML (`venta.id`), útil para contrastar con el panel de Mercado Libre; la tabla pasó de 8 a 9 columnas

### Changed

- **Paginación siempre visible en Ventas ML**: el control de paginación se muestra también cuando solo existe una página (antes solo aparecía con `totalPages > 1`, lo que daba la impresión de no existir), junto al resumen "Mostrando X–Y de Z"

## [1.0.0] - 2026-10-20

### Changed

- **Migración de Angular 19.2.21 a Angular 22.2.3** (TypeScript 6.0.3, RxJS 7.8)
  - Actualizados todos los paquetes `@angular/*` a v22, `ngx-spinner` a v22 y migraciones de código 20→22 (change detection `Eager`, safe optional chaining, `withXhr`)
  - ESLint migrado a flat config (`eslint.config.js`) con `angular-eslint` + `typescript-eslint`; lint en 0 errores
  - Se mantiene AdminLTE 3 y la arquitectura NgModule (sin cambios de UI)
- **Gestor de paquetes**: el frontend usa **pnpm**; se retiró `package-lock.json` (lockfile dual desactualizado) y se ignora en `.gitignore`
- Documentación (`README.md`) actualizada a Angular 22, Node >= 20 y pnpm

### Fixed

- **Change detection zoneless**: desde Angular 21 la app corre *zoneless* por defecto y las respuestas HTTP ya no repintaban las vistas. Añadido `provideZoneChangeDetection()` en `AppModule`; tablas como **Compras** ahora cargan sin necesidad de un click
- **Entidades**: el listado leía `response.data` como si fuera un array, pero el servicio devuelve `data: { entities, count }`; corregido a `data.entities` / `data.count` (único listado desfasado; el resto verificado)
- Añadido spec de `pdf-generator.service` que valida la generación de etiquetas (JsBarcode + pdfmake); **16/16 tests en verde**

## [0.0.107] - 2026-10-19

### Added

- **Estado persistente de los listados** (guardado en `localStorage` mediante el nuevo servicio `ListStateService`)
  - Al volver desde una vista de detalle se conservan página, orden, búsqueda, tamaño de página y los filtros propios de cada pantalla
  - Aplicado a: **Ventas**, **Artículos** (búsqueda, activos, con stock, solo vigentes), **Entidades**, **Recepciones**, **Ajustes de inventario**, **Compras** (período mes/año) y **Reportes** (período del reporte mensual)
  - Botón **"Volver atrás"** en las vistas de detalle: Ver venta, Ver artículo, Entidad (ver/editar), Ver recepción y Ver ajuste de inventario
- **`app-simple-table`**
  - Input `initialState` para restaurar el estado de la tabla al iniciar
  - Output `stateChange` que emite el estado tras cada cambio de página, orden o búsqueda (necesario en tablas client-side)
  - Salto automático a la última página válida cuando la página actual queda fuera de rango

### Changed

- Renombrados los outputs con prefijo `on` para cumplir `@angular-eslint/no-output-on-prefix` y `no-output-native`: `onView`/`onEdit`/`onDelete` → `view`/`edit`/`delete`, `onClose` → `cerrado`, `onAsociada` → `asociada`, `onVinculada` → `vinculada`, `onPrintLabel` → `printLabel` (bindings actualizados en los templates consumidores)
- Reporte mensual: recuerda el último período (mes/año) consultado
- `label-modal` y `verArticulos`: eliminados `console.log` de debug; `conteo-multiple`: eliminado `ngOnInit` vacío
- Lint del frontend en **0 errores y 0 warnings** (antes 63); regla `prefer-standalone` desactivada (el proyecto es NgModule por diseño)
- `firebase.json`: definido `"site": "llamativo-admin"` en Hosting para evitar el error *"resolving hosting target of a site with no site name or target name"*

## [0.0.105] - 2026-10-08

### Changed

- El enlace **"Ventas ML"** del menú lateral pasó a estar debajo de **"Ventas"**; se eliminó el grupo "MercadoLibre", que solo contenía ese ítem

## [0.0.104] - 2026-10-07

### Added

- **Módulo MercadoLibre - Ventas ML** (`/mercado-libre/ventas-ml`)
  - Listado de ventas sincronizadas desde MercadoLibre con filtros y paginación
  - Botón "Sincronizar desde ML" para importar órdenes
  - Botón "Asociar" para crear una venta del sistema desde una venta ML (modal con tipo documento, cliente y medio pago; MercadoPago preseleccionado y bloqueado)
  - Selección manual del producto del sistema cuando un producto de ML no tiene SKU (`producto_mapping`), con búsqueda local mientras se escribe
  - Botón "Vincular" para asociar una venta ML a una venta ya existente del sistema (modal con las últimas 10 ventas sin asociar, de más reciente a más antigua)
  - Vista de detalle de venta ML con órdenes y productos (SKU, cantidad, precio), comisión ML y costo de envío
  - Badges de estado (pagada, entregada, cancelada) y de asociación
  - Los costos extra "Envío ML" y "Comisión ML" se crean al asociar o vincular
- **Venta del sistema vinculada a Mercado Libre**
  - Banner con los datos de la venta ML enlazada dentro del detalle de la venta del sistema, con acceso a su vista
- **Alertas con auto-cierre**
  - Alertas de tipo success e info se cierran automáticamente en 5 segundos
  - Barra de progreso visible con color que acompaña el tipo de alerta
  - Timer preciso usando `NgZone.runOutsideAngular` + `ChangeDetectorRef`

### Changed

- Notificaciones ahora muestran hora (HH:mm) junto a la fecha
- Conteo múltiple: límite aumentado a 15 productos, contador de unidades
- Modal de costos extra carga valores por defecto de la última venta del producto
- Entorno de desarrollo: `environment.dev.ts`, `Dockerfile.dev` y `docker-compose.dev.yml`

## [0.0.92] - 2026-07-29

### Added

- **Reporte mensual: porcentaje de diferencia en resumen financiero**
  - Agregado porcentaje de variación entre mes actual y mes anterior
  - Porcentaje en verde si es positivo, rojo si es negativo
  - Tamaño de fuente menor para el porcentaje
  - Aplicado a: Ventas, Costo, Costo Extra, Ganancia Neta, Ticket Promedio, Ganancia

## [0.0.80] - 2026-04-21

### Corregido

- **`ng-select` en múltiples componentes**: reemplazado patrón incorrecto `<ng-option *ngFor value="{{ item.id }}">` por uso correcto de `[items]`, `bindLabel` y `bindValue`, lo que corregía que las opciones no se mostraban en el selector
- **`NewInventoryComponent`**: valor inicial de `movementType` cambiado de string `'4'` a número `4` para coincidir con el tipo del `id` devuelto por la API
- **`FinalizaVentaComponent`**: valores iniciales de `id_cliente`, `id_medio_pago` e `id_tipo_documento` cambiados de strings centinela a `null`, permitiendo que el placeholder de `ng-select` se muestre correctamente; validaciones manuales actualizadas a `!value`
- **Componentes afectados**: `newInventory`, `finaliza-venta`, `finalizaRecepcion`, `entidades/create`

## [0.0.79] - 2026-04-20

### Eliminado

- `assets/css/dataTables.bootstrap4.min.css` y `assets/js/dataTables.bootstrap4.min.js`: archivos sin uso (DataTables fue removido en v0.0.73)

### Corregido

- **`HydrocontrolComponent`**: error NG0203 (`_NgZone` injection failed) corregido inyectando `EnvironmentInjector` y envolviendo todas las llamadas a `AngularFireDatabase` (`list()`, `valueChanges()`, `remove()`) en `runInInjectionContext`

### Modificado

- **Angular actualizado de 18.2.13 a 19.2.21**

## [0.0.78] - 2026-04-13

### Agregado

- **Conteo Aleatorio de Inventario** (`/inventario/conteo-aleatorio`)
  - Nuevo componente con formulario para registrar el conteo físico de un producto
  - Muestra el producto con menor fecha de último conteo (`last_cont`)
  - Registra la cantidad contada; si hay diferencia, crea un ajuste de inventario automáticamente
  - Alerta de resultado con diferencia en unidades y botón para continuar con el siguiente producto
  - Botón "Saltar" para pasar al siguiente producto sin contar
  - Integrado en el módulo `InventarioModule` y la ruta `inventario/conteo-aleatorio`
  - Enlace en sidebar bajo Inventario → Conteo Aleatorio
- **Sección de Ajustes de Inventario en Reporte Mensual**
  - Tarjeta con resumen: cantidad de ajustes, ingresos (u.), egresos (u.), costo neto, IVA y costo total
  - Sección incluida en el PDF generado del reporte mensual

### Corregido

- **Interfaz `Product`** (`product.model.ts`): propiedad `last_cont: Date` faltante agregada
- **`target="_blank"` en `SimpleTableComponent`**: eliminado del botón "Ver" para que los enlaces abran en la misma pestaña por defecto (Ctrl+Click sigue abriendo en nueva pestaña)

## [0.0.77] - 2026-04-07

### Agregado

- **Módulo Inventario** (`/inventario`)
  - Nuevo módulo lazy-loaded que agrupa Recepciones y Ajustes de Inventario
  - Recepciones movidas a `inventario/recepciones`
  - Ajustes de inventario movidos a `inventario/ajustes`
- **Menú sidebar desplegable "Inventario"** con sub-ítems Recepciones y Ajustes de Inventario (AdminLTE treeview)
- **Columna Fecha** en la tabla de Ajustes de Inventario (campo `createdAt`, formato `dd/mm/aaaa`)
- **Soporte `rowLink` en `SimpleTableComponent`**: el botón "Ver" se convierte en `<a href>` real cuando se provee `rowLink`, habilitando apertura en nueva pestaña
- **Links de movimientos reales** en la vista de detalle de artículo (Venta, Recepción, Ajuste de inventario)
- **Links reales** en la tabla de artículos (botón Ver como enlace)

### Modificado

- `SimpleTableComponent`: nuevo input `rowLink?: (row: any) => string`
- Rutas de recepciones y ajustes actualizadas en sidebar, componentes y navegaciones programáticas
- `verArticulos`: función `movementLink` convertida a arrow function para uso como referencia de input
- Error handler del reporte mensual: eliminada alerta duplicada (ya manejada por `ErrorInterceptor`)
- `tsconfig.json`: `ignoreDeprecations` revertido a `"5.0"` (máximo soportado en TypeScript 5.9.x)
- `strictPropertyInitialization` eliminado de `angularCompilerOptions` (no permitido ahí)

## [0.0.76] - 2026-03-03

### Agregado

- Suite de pruebas unitarias para `SimpleTableComponent` (11 tests)
  - Validación de creación y valores por defecto (3 tests)
  - Pruebas de visualización de datos en modo cliente (1 test)
  - Validación de eventos y emisores (onView, onEdit, dataRequest) (3 tests)
  - Pruebas de formateo de celdas y ordenamiento (2 tests)
  - Validación de cálculos de paginación cliente/servidor (2 tests)

### Mejorado

- Cobertura de tests iniciada con componente crítico de la aplicación
- Configuración de Karma y Jasmine para ejecución de tests

## [0.0.75] - 2026-03-01

### Agregado

- Nuevo componente `CrearCompraComponent` con formulario modal completo para registrar compras manualmente
- Botón "Registrar compra" en el listado de compras que reemplaza la obtención desde API
- Endpoint `createCompra` y `getProveedores` en constantes de API
- Formulario con validaciones reactivas: proveedor, tipo documento, montos, observaciones
- Carga dinámica de proveedores, tipos de compra y tipos de documento en el formulario

### Modificado

- Eliminado método `getDataFromApi()` del componente de compras (ya no se obtienen compras desde API externa)
- Módulo de compras actualizado para declarar `CrearCompraComponent`

## [0.0.74] - 2026-02-19

### Corregido

- Dirección de ordenamiento predeterminada en `SimpleTableComponent` (descendente por defecto)

## [0.0.73] - 2026-02-09

### Agregado

- Nuevo componente reutilizable `SimpleTableComponent` con paginación, ordenamiento y búsqueda integrados
- Interceptores HTTP: `AuthInterceptor` para headers de autorización y `ErrorInterceptor` para manejo centralizado de errores
- Validación de token JWT en `AuthService`
- Formateo de moneda en columnas de tablas
- Nuevos modelos y tipos para ventas (`sale.model.ts`)
- Configuración de Firebase en archivos de entorno

### Modificado

- Refactorización de `VerVentaComponent` para usar `SimpleTableComponent` en lugar de DataTables
- Refactorización masiva de tablas en múltiples módulos para usar `SimpleTableComponent`:
  - Artículos, Ajustes de inventario, Nuevo inventario, Ver inventario
  - Compras, Entidades, Recepciones, Reportes, Ventas
- Simplificación de `ApiService` eliminando código redundante
- Refactorización de `HydrocontrolComponent` con mejor estructura HTML y lógica
- Actualización de constantes compartidas y modelos de entidad
- Eliminación de dependencias de DataTables del proyecto

### Mejorado

- Arquitectura de tablas unificada con componente reutilizable
- Manejo centralizado de errores HTTP en toda la aplicación
- Mejor separación de responsabilidades en servicios
- Reducción significativa de código duplicado en componentes de listado

## [0.0.72] - 2026-01-25

### Agregado

- Validación de longitud máxima para código de barras (13 caracteres)
- Mensajes de error detallados para todos los campos del formulario de productos
- Validación en tiempo real con feedback visual para campos inválidos
- Sistema de marcado automático de notificaciones como leídas al hacer clic
- Navegación automática a enlaces de notificaciones al interactuar con ellas
- Documentación inicial del CHANGELOG y README

### Modificado

- Refactorización del componente de navegación (`NavbarComponent`) para usar Router en lugar de routerLink
- Mejora en el componente `AlertModalComponent`
- Eliminación de console.logs innecesarios en formularios

### Corregido

- Validación de código de barras que causaba rechazo de formularios válidos
- Problemas de navegación en notificaciones
- Campos de formulario que no mostraban mensajes de error apropiados

## [0.0.71] - 2025-10-24

### Características Principales

- ✅ Sistema de autenticación con JWT
- ✅ Gestión completa de productos e inventario
- ✅ Módulo de ventas y compras
- ✅ Dashboard con métricas y estadísticas
- ✅ Sistema de notificaciones en tiempo real
- ✅ Integración con Mercado Libre y PrestaShop
- ✅ Diseño responsive con AdminLTE
- ✅ Interfaz intuitiva y moderna

### Stack Tecnológico

- Angular 18.2.13
- TypeScript 5.5.4
- Bootstrap 5.3.3
- AdminLTE 3.x
- RxJS 7.8.x
- SweetAlert2
- NgxSpinner

### Módulos Implementados

#### Artículos

- CRUD completo de productos
- Gestión de stock y precios
- Sincronización con marketplaces
- Control de productos activos/inactivos
- Sistema de productos deprecados

#### Ventas

- Registro de ventas
- Gestión de clientes
- Historial de transacciones
- Reportes de ventas

#### Compras

- Registro de compras
- Gestión de proveedores
- Seguimiento de órdenes de compra
- Historial de compras

#### Dashboard

- Métricas de inventario
- Estadísticas de ventas
- Gráficos interactivos
- Resumen de operaciones

#### Reportes

- Reportes de inventario
- Reportes de ventas
- Reportes personalizados
- Exportación de datos

#### Entidades

- Gestión de clientes
- Gestión de proveedores
- Información de contacto
- Historial de transacciones

### Integraciones

- **Mercado Libre**: Sincronización automática de productos y precios
- **PrestaShop**: Gestión de catálogo online
- **Firebase**: Hosting y despliegue automático

### Características de UX/UI

- Diseño responsive para dispositivos móviles y desktop
- Tema AdminLTE con componentes Bootstrap
- Indicadores de carga (spinners) en operaciones asíncronas
- Alertas y notificaciones con SweetAlert2
- Validación de formularios en tiempo real
- Mensajes de error descriptivos
- Navegación intuitiva
- Breadcrumbs para orientación del usuario

### Seguridad

- Autenticación basada en JWT
- Guards para protección de rutas
- Manejo seguro de tokens
- Interceptores HTTP para headers de autorización
- Sesión con timeout automático

### Performance

- Lazy loading de módulos
- Compilación AOT en producción
- Optimización de bundles
- Cache de assets estáticos
- Minificación de código

---

## Guía de Versionado

Este proyecto usa versionado automático:

- **MAJOR.MINOR.PATCH** (ej: 0.0.71)
- El número **PATCH** se incrementa automáticamente con cada `npm run deploy`
- Los cambios **MINOR** y **MAJOR** se actualizan manualmente cuando corresponda

### Cuándo Incrementar Versiones

- **PATCH** (0.0.X): Bug fixes, mejoras menores, cambios de UI pequeños
- **MINOR** (0.X.0): Nuevas características, módulos nuevos, cambios significativos
- **MAJOR** (X.0.0): Cambios que rompen compatibilidad, reescrituras mayores

---

## Historial de Cambios Anteriores

Los cambios anteriores a esta versión no fueron documentados en este CHANGELOG.
Para información sobre versiones anteriores, consultar el historial de commits en el repositorio.
