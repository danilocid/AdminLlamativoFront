import {
  HttpContext,
  HttpContextToken,
  HttpInterceptorFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AlertService } from '../services/alert.service';

/**
 * Con `true`, el interceptor no muestra su alerta genérica: la petición la
 * maneja el propio componente (p. ej. un 404 esperado, como "producto no
 * encontrado" al escanear un SKU). El 401 se sigue manejando igual.
 */
export const OMITIR_ALERTA_GLOBAL = new HttpContextToken<boolean>(() => false);

/** Contexto listo para pasar a `ApiService`: `{ context: sinAlertaGlobal() }` */
export const sinAlertaGlobal = (): HttpContext =>
  new HttpContext().set(OMITIR_ALERTA_GLOBAL, true);

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const alertService = inject(AlertService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Ha ocurrido un error inesperado';

      if (error.error instanceof ErrorEvent) {
        // Error del cliente
        errorMessage = `Error: ${error.error.message}`;
      } else {
        // Error del servidor
        switch (error.status) {
          case 0:
            errorMessage = 'No se pudo conectar con el servidor';
            break;
          case 401:
            errorMessage =
              'Sesión expirada. Por favor, inicie sesión nuevamente';
            // Solo se borra la sesión: la impresora de QZ y el estado de los
            // listados (también en localStorage) se conservan
            localStorage.removeItem('token');
            sessionStorage.clear();
            router.navigate(['/login']);
            break;
          case 403:
            errorMessage = 'No tiene permisos para realizar esta acción';
            break;
          case 404:
            errorMessage =
              error.error?.serverResponseMessage || 'Recurso no encontrado';
            break;
          case 500:
            errorMessage = 'Error interno del servidor';
            break;
          default:
            errorMessage =
              error.error?.serverResponseMessage ||
              error.message ||
              errorMessage;
        }
      }

      // Mostrar alerta solo si no es un 401 (ya se maneja con redirect)
      if (error.status !== 401 && !request.context.get(OMITIR_ALERTA_GLOBAL)) {
        alertService.alertBasic('Error', errorMessage, 'error');
      }

      return throwError(() => ({ ...error, message: errorMessage }));
    }),
  );
};
