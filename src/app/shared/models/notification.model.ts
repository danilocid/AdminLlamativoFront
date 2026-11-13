/**
 * Color de la notificación (clases de Bootstrap/AdminLTE):
 * - success = verde → notificación no crítica (por defecto)
 * - warning = amarillo → notificación más crítica
 * - danger = rojo → notificación crítica
 * - info = celeste → exclusiva de nuevas ventas de Mercado Libre
 */
export type NotificationColor = 'success' | 'warning' | 'danger' | 'info';

export interface Notification {
  id: number;
  title: string;
  description: string;
  readed: boolean;
  createdAt: Date;
  url: string;
  /**
   * Color enviado por el backend. Es opcional: mientras el backend no lo
   * envíe, el front clasifica el color con reglas (ver navbar.component).
   */
  color?: NotificationColor;
}
