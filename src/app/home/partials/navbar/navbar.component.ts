import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  HostListener,
} from '@angular/core';
import { Subscription, timer } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { Notification } from 'src/app/shared/models/notification.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import { AuthService } from 'src/app/shared/services/auth.service';
import { sinAlertaGlobal } from 'src/app/shared/interceptors/error.interceptor';
import { ApiResponse } from 'src/app/shared/models';

/** Cada cuánto se refrescan las notificaciones mientras la pestaña está visible */
export const INTERVALO_NOTIFICACIONES_MS = 2 * 60 * 1000;

@Component({
  standalone: false,
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent implements OnInit, OnDestroy {
  constructor(
    readonly http: HttpClient,
    private router: Router,
    private alertService: AlertService,
    private authService: AuthService,
  ) {}

  apiService = new ApiService(this.http);
  notifications: Notification[] = [];
  unReadedNotifications: number = 0;

  /**
   * true → el dropdown muestra notificaciones dummy con los 4 colores
   * (para validar el estilo sin depender del backend).
   * false → notificaciones reales del backend: usa su `color` si lo trae,
   * o las clasifica en el front con getColorClass().
   */
  readonly USE_DUMMY_NOTIFICATIONS: boolean = false;

  /** Datos dummy que cubren los 4 colores (verde, amarillo, rojo, celeste). */
  private readonly dummyNotifications: Notification[] = [
    {
      id: 9001,
      title: 'Compra registrada exitosamente',
      description: 'Factura N° 1234 de Proveedor SpA registrada desde el RCV.',
      readed: false,
      createdAt: new Date(),
      url: '/compras',
      color: 'success',
    },
    {
      id: 9002,
      title: 'Notificación del sistema',
      description: 'Listado de precios exportado sin novedades.',
      readed: true,
      createdAt: new Date(Date.now() - 3600000),
      url: '',
      color: 'success',
    },
    {
      id: 9003,
      title: 'Producto no publicado',
      description: 'El producto Zapatillas Running (45) no está publicado.',
      readed: false,
      createdAt: new Date(Date.now() - 7200000),
      url: '/articulos/editar/45',
      color: 'warning',
    },
    {
      id: 9004,
      title: 'Stock diferente: Polera Básica',
      description: 'Mercado Libre tiene 3 unidades y el sistema 5.',
      readed: false,
      createdAt: new Date(Date.now() - 10800000),
      url: '/articulos/editar/12',
      color: 'warning',
    },
    {
      id: 9005,
      title: 'Error en scraping RCV',
      description: 'Error al importar compras del RCV para 11/2026: timeout.',
      readed: false,
      createdAt: new Date(Date.now() - 14400000),
      url: '/compras',
      color: 'danger',
    },
    {
      id: 9006,
      title: 'Venta ML vinculada',
      description:
        'Envío #123456 - Juan Pérez - $45.990 - Venta #789 - paid',
      readed: false,
      createdAt: new Date(Date.now() - 18000000),
      url: '/ventas/ver/789',
      color: 'info',
    },
    {
      id: 9007,
      title: 'Venta ML pendiente',
      description:
        'Envío #123457 - María Soto - $29.990 - Sin asociar - preparing',
      readed: true,
      createdAt: new Date(Date.now() - 21600000),
      url: '/mercado-libre/ventas-ml/ver/55',
      color: 'info',
    },
  ];

  private polling?: Subscription;

  ngOnInit() {
    this.getNotifications();
    // Refresco periódico (las notificaciones las crean procesos automáticos:
    // el job diario, el scraper del RCV, la sincronización de ventas ML).
    // Con la pestaña oculta no se consulta.
    this.polling = timer(
      INTERVALO_NOTIFICACIONES_MS,
      INTERVALO_NOTIFICACIONES_MS,
    ).subscribe(() => {
      if (!document.hidden) {
        this.getNotifications(true);
      }
    });
  }

  ngOnDestroy() {
    this.polling?.unsubscribe();
  }

  /** Al volver a la pestaña se refresca de inmediato */
  @HostListener('document:visibilitychange')
  onVisibilityChange() {
    if (!document.hidden) {
      this.getNotifications(true);
    }
  }

  logout() {
    this.alertService.verificationAlertWithFunction(
      'Cerrar sesión',
      '¿Está seguro que desea cerrar sesión?',
      'Sí, cerrar sesión',
      'Cancelar',
      'question',
      () => {
        this.authService.logout();
      },
    );
  }

  /** @param silencioso sin alerta si falla (refrescos automáticos) */
  getNotifications(silencioso = false) {
    // Modo dummy: solo para validar los colores (ver USE_DUMMY_NOTIFICATIONS)
    if (this.USE_DUMMY_NOTIFICATIONS) {
      this.notifications = this.dummyNotifications;
      this.unReadedNotifications = this.notifications.filter(
        (x) => !x.readed,
      ).length;
      return;
    }

    this.apiService
      .get<ApiResponse<Notification[]>>(
        ApiRequest.getNotificaciones,
        silencioso ? { context: sinAlertaGlobal() } : undefined,
      )
      .subscribe({
      next: (resp) => {
        this.notifications = resp.data;
        this.unReadedNotifications = this.notifications.filter(
          (x) => !x.readed,
        ).length;
      },
    });
  }

  /**
   * Color de la notificación (clase Bootstrap):
   * - info (celeste): exclusivo de las nuevas ventas de Mercado Libre
   * - danger (rojo): errores críticos
   * - warning (amarillo): avisos más críticos (stock/precio/publicación)
   * - success (verde): el resto (no críticas)
   *
   * Si el backend envía `color`, se respeta sin clasificar.
   */
  getColorClass(notification: Notification): string {
    if (notification.color) {
      return notification.color;
    }

    const title = (notification.title || '').trim().toLowerCase();

    // Celeste: solo nuevas ventas de Mercado Libre
    if (title.startsWith('venta ml')) {
      return 'info';
    }

    // Rojo: críticas
    if (title.startsWith('error')) {
      return 'danger';
    }

    // Amarillo: más críticas
    const avisos = [
      'no publicado',
      'propiedad faltante',
      'stock diferente',
      'precio diferente',
      'no encontrado',
    ];
    if (avisos.some((aviso) => title.includes(aviso))) {
      return 'warning';
    }

    // Verde: no críticas
    return 'success';
  }

  markAsReaded(notification: Notification) {
    // Si ya no existe (404, p. ej. la borró el deduplicador) solo se refresca la lista
    this.apiService
      .post(
        ApiRequest.markAsReaded + '/' + notification.id,
        {},
        { context: sinAlertaGlobal() },
      )
      .subscribe({
        next: () => this.getNotifications(),
        error: () => this.getNotifications(),
      });
  }

  onNotificationClick(event: Event, notification: Notification) {
    event.preventDefault();

    // Modo dummy: marcar leída localmente, sin llamar al backend
    if (this.USE_DUMMY_NOTIFICATIONS) {
      notification.readed = true;
      this.unReadedNotifications = this.notifications.filter(
        (x) => !x.readed,
      ).length;
      this.navigateToUrl(notification.url);
      return;
    }

    // Marcar como leída si no lo está
    if (!notification.readed) {
      this.apiService
        .post(
          ApiRequest.markAsReaded + '/' + notification.id,
          {},
          { context: sinAlertaGlobal() },
        )
        .subscribe({
          next: () => {
            // Navegar después de marcar como leída
            this.navigateToUrl(notification.url);
          },
          // Si ya no existe (404) igual se navega y se refresca la lista
          error: () => {
            this.getNotifications();
            this.navigateToUrl(notification.url);
          },
        });
    } else {
      // Si ya está leída, simplemente navegar
      this.navigateToUrl(notification.url);
    }
  }

  private navigateToUrl(url: string) {
    if (url && url !== 'null') {
      // Si es un enlace externo (http/https), abrir en nueva pestaña
      if (/^https?:\/\//i.test(url)) {
        window.open(url, '_blank');
      } else {
        // Si es ruta interna, navegar normalmente
        this.router.navigateByUrl(url);
      }
    }
  }
}
