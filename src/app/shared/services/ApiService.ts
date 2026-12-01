import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

/** Opciones extra de una petición (p. ej. `{ context: sinAlertaGlobal() }`) */
export interface ApiRequestOptions {
  context?: HttpContext;
}

/**
 * Servicio centralizado para peticiones HTTP.
 * Los headers de autenticación son manejados automáticamente por AuthInterceptor.
 * Los errores son manejados automáticamente por ErrorInterceptor.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(readonly http: HttpClient) {}

  post<T = any>(
    url: string,
    body: object,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.post<T>(url, body, options);
  }

  patch<T = any>(
    url: string,
    body: any,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.patch<T>(url, body, options);
  }

  put<T = any>(
    url: string,
    body: any,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.put<T>(url, body, options);
  }

  get<T = any>(url: string, options: ApiRequestOptions = {}): Observable<T> {
    return this.http.get<T>(url, options);
  }

  getWithParams<T = any>(
    url: string,
    params: any,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.get<T>(url, { ...options, params });
  }
}
