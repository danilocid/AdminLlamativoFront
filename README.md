# Llamativo Admin - Frontend

Frontend de administración para Llamativo, desarrollado con Angular 22. Sistema de gestión integral para productos, inventarios, ventas, compras y reportes con integración a Mercado Libre.

## Versión Actual

**1.0.16**

La versión se incrementa automáticamente (patch) en cada deploy mediante `pnpm version patch`.

## Tecnologías

- **Angular**: 22.2.3
- **TypeScript**: 6.0.3
- **Bootstrap**: 5.3.3
- **AdminLTE**: 3.x
- **RxJS**: 7.8.x
- **SweetAlert2**: Para notificaciones y alertas
- **NgxSpinner**: Para indicadores de carga
- **Chart.js**: Para gráficos interactivos
- **Firebase**: Autenticación y hosting

## Características Principales

- 🔐 Sistema de autenticación con JWT e interceptores HTTP
- 📦 Gestión completa de productos e inventario
- 📊 **Conteo aleatorio de inventario** con ajuste automático de stock
- 🛒 Módulo de ventas y compras
- 💰 **Finanzas**: cuentas, movimientos, ventas por cobrar y liberaciones de Mercado Libre
- 📊 Dashboard con métricas y estadísticas
- 🔔 Sistema de notificaciones en tiempo real
- 🏪 **Integración con Mercado Libre**: sincronización de productos, precios, stock y ventas
- 📱 Diseño responsive con AdminLTE
- ✅ Validación de formularios en tiempo real
- 🎨 Interfaz intuitiva y moderna
- 📋 Tablas con ordenamiento, búsqueda y paginación (sin jQuery)
- 🔄 Alertas info/success con auto-cierre y barra de progreso

## Requisitos Previos

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- Angular CLI 22.x

## Instalación

```bash
# Instalar dependencias (el gestor de paquetes es pnpm)
pnpm install

# Instalar Angular CLI globalmente (si no está instalado)
pnpm add -g @angular/cli@22
```

## Configuración

### Variables de Entorno

El proyecto utiliza diferentes archivos de configuración para cada ambiente:

- `environment.ts` - Desarrollo
- `environment.qa.ts` - QA/Testing
- `environment.prod.ts` - Producción

Cada archivo debe contener:

```typescript
export const environment = {
  production: boolean,
  apiUrl: string, // URL del backend
  // Otras configuraciones...
};
```

## Scripts Disponibles

### Desarrollo

```bash
# Servidor de desarrollo (HTTPS)
pnpm start

# Servidor de desarrollo - ambiente específico
pnpm run start:dev      # Desarrollo
pnpm run start:qa       # QA
pnpm run start:prod     # Producción
```

Navega a `https://localhost:4200/`. La aplicación se recargará automáticamente si cambias algún archivo.

### Build

```bash
# Build para producción
pnpm run build

# Build con watch mode
pnpm run watch
```

Los artefactos se almacenarán en el directorio `dist/`.

### Testing

```bash
# Ejecutar pruebas unitarias
pnpm test

# Ejecutar tests en modo headless (sin abrir navegador)
pnpm test -- --browsers=ChromeHeadless --watch=false

# Ejecutar linter
pnpm run lint

# Análisis de código con SonarQube
pnpm run scanner
```

**Tests Actuales:**

- SimpleTableComponent: 11 tests unitarios cubriendo paginación, ordenamiento, eventos y formateo de datos

### Despliegue

```bash
# Deploy a Firebase (incrementa versión automáticamente)
pnpm run deploy
```

Este comando:

1. Incrementa la versión patch automáticamente
2. Construye el proyecto para producción
3. Despliega a Firebase Hosting

## Estructura del Proyecto

```
src/
├── app/
│   ├── home/                 # Módulo principal
│   │   ├── articulos/        # Gestión de productos
│   │   ├── compras/          # Módulo de compras
│   │   ├── dashboard/        # Dashboard principal
│   │   ├── entidades/        # Gestión de entidades
│   │   ├── finances/         # Finanzas: cuentas, movimientos, por cobrar y por liberar
│   │   ├── partials/         # Navbar, sidebar, footer
│   │   ├── recepciones/      # Recepciones de mercancía
│   │   ├── reportes/         # Reportes y estadísticas
│   │   ├── ventas/           # Módulo de ventas
│   │   └── mercado-libre/    # Ventas ML y sincronización
│   ├── login/                # Autenticación
│   └── shared/               # Servicios y utilidades compartidas
│       ├── components/       # Componentes reutilizables
│       │   ├── date-range-picker/ # Selector de rango de fechas
│       │   └── simple-table/ # Tabla con ordenamiento y paginación
│       ├── guards/           # Guards de autenticación
│       ├── interceptors/     # Auth y Error interceptors
│       ├── models/           # Modelos de datos
│       ├── services/         # ApiService, AuthService, etc.
│       └── utils/            # Utilidades
├── assets/                   # Recursos estáticos
│   ├── css/                  # Estilos globales
│   ├── img/                  # Imágenes
│   ├── js/                   # Scripts externos
│   └── plugins/              # Plugins de terceros
└── environments/             # Configuraciones por ambiente
```

## Módulos Principales

### Artículos

- Crear, editar y eliminar productos
- Gestión de stock y precios
- Sincronización con Mercado Libre
- Validación de códigos de barras
- Productos deprecados y activos/inactivos

### Ventas

- Registro de ventas
- Gestión de clientes
- Historial de transacciones
- Ventas pendientes de pago

### Ventas de Mercado Libre (`/mercado-libre/ventas-ml`)

- Sincronización de órdenes desde Mercado Libre
- Listado paginado con columna **ID** de la venta ML, resumen "Mostrando X–Y de Z" y paginación siempre visible (aunque solo haya una página)
- Detalle de ventas ML (órdenes, productos, comisión y envío)
- Asociación: crea una venta del sistema desde una venta ML
- Vinculación: asocia una venta ML a una venta ya existente del sistema
- Selección manual de producto cuando un producto de ML no tiene SKU
- Enlace desde la venta del sistema a la venta ML enlazada

### Finanzas (`/finanzas`)

- **Cuentas**: banco, billetera, efectivo o inversión, con saldo inicial a una fecha y saldo actual
- **Movimientos**: ingresos, egresos y transferencias, con filtros por cuenta, tipo, categoría y rango de fechas
- **Por cobrar**: ventas que se guardaron pendientes de pago y registro de su pago
- **Por liberar**: ventas de Mercado Libre pagadas cuyo dinero todavía no llega y registro de lo recibido
- **Medios de pago**: cuenta que recibe automáticamente las ventas de cada medio de pago
- **Categorías** de ingresos y egresos

### Compras

- Registro de compras
- Gestión de proveedores
- Seguimiento de órdenes

### Dashboard

- Métricas de inventario
- Estadísticas de ventas
- Gráficos interactivos
- Notificaciones importantes

### Reportes

- Reportes de inventario
- Reportes de ventas
- Reportes personalizados
- Exportación de datos

## Convenciones de Código

- **Nomenclatura**: camelCase para variables y funciones, PascalCase para clases
- **Componentes**: Un componente por archivo
- **Servicios**: Inyección de dependencias mediante constructor
- **Observables**: Usar async pipe cuando sea posible
- **Estilos**: SCSS con scope por componente

## Mejores Prácticas

1. **Lazy Loading**: Los módulos se cargan bajo demanda
2. **Reactive Forms**: Para formularios complejos con validaciones
3. **Guards**: Protección de rutas según autenticación
4. **Interceptors**: Manejo centralizado de autenticación y errores HTTP
5. **Error Handling**: Manejo consistente de errores con SweetAlert2
6. **Loading States**: Indicadores de carga para mejor UX
7. **Sin jQuery en componentes**: Uso de Angular puro para tablas y UI

## Componentes Compartidos

### SimpleTableComponent

Componente de tabla reutilizable sin dependencias jQuery, con soporte para:

- Ordenamiento por columnas (click en headers)
- Búsqueda/filtrado en tiempo real
- Paginación local y server-side
- Columnas personalizables con `valueGetter`
- Acciones (ver, editar, eliminar)
- Estados de carga

**Uso básico (datos locales):**

```html
<app-simple-table [data]="items" [columns]="columns" (onView)="ver($event)" (onEdit)="editar($event)" (onDelete)="eliminar($event)"> </app-simple-table>
```

**Uso con paginación server-side:**

```html
<app-simple-table [data]="items" [columns]="columns" [serverSide]="true" [totalRecords]="totalRegistros" [loading]="cargando" (dataRequest)="cargarDatos($event)"> </app-simple-table>
```

## Interceptores HTTP

### AuthInterceptor

Agrega automáticamente el token JWT a todas las peticiones HTTP.

### ErrorInterceptor

Maneja errores HTTP de forma centralizada:

- **401**: Redirige al login automáticamente
- **403**: Muestra mensaje de acceso denegado
- **500**: Muestra error del servidor

## Soporte de Navegadores

- Chrome (última versión)
- Firefox (última versión)
- Safari (última versión)
- Edge (última versión)

## Versionado

El proyecto sigue [Versionado Semántico](https://semver.org/lang/es/):

- **MAJOR**: Cambios incompatibles con versiones anteriores
- **MINOR**: Nueva funcionalidad compatible
- **PATCH**: Correcciones de bugs compatibles

La versión se incrementa automáticamente en el campo PATCH con cada deploy.

## Contribución

Para contribuir al proyecto:

1. Asegúrate de que el código pase todas las pruebas
2. Sigue las convenciones de código establecidas
3. Documenta los cambios en el CHANGELOG.md
4. Actualiza el README si es necesario

## Documentación Adicional

Para más información sobre Angular CLI:

- [Angular CLI Overview and Command Reference](https://angular.io/cli)
- [Angular Documentation](https://angular.io/docs)

## Licencia

Propietario - Todos los derechos reservados

## Contacto

Danilo Cid - Desarrollador Principal
