import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';

/** Parámetros de query que acepta HttpClient */
export type ParametrosConsulta = Record<
  string,
  string | number | boolean | readonly (string | number | boolean)[]
>;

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

  post<T = ApiResponse>(
    url: string,
    body: object,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.post<T>(url, body, options);
  }

  patch<T = ApiResponse>(
    url: string,
    body: object,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.patch<T>(url, body, options);
  }

  put<T = ApiResponse>(
    url: string,
    body: object,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.put<T>(url, body, options);
  }

  get<T = ApiResponse>(url: string, options: ApiRequestOptions = {}): Observable<T> {
    return this.http.get<T>(url, options);
  }

  getWithParams<T = ApiResponse>(
    url: string,
    params: ParametrosConsulta,
    options: ApiRequestOptions = {},
  ): Observable<T> {
    return this.http.get<T>(url, { ...options, params });
  }

  delete<T = ApiResponse>(url: string, options: ApiRequestOptions = {}): Observable<T> {
    return this.http.delete<T>(url, options);
  }
}
