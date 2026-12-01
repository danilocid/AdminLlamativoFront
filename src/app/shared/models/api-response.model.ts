/**
 * Formato estándar de respuesta del backend:
 * `{ serverResponseCode, serverResponseMessage, data }`.
 *
 * Uso: `this.apiService.get<ApiResponse<Product[]>>(url)` deja `resp.data`
 * tipado como `Product[]` en vez de `any`.
 */
export interface ApiResponse<T = unknown> {
  serverResponseCode: number;
  serverResponseMessage: string;
  data: T;
  /** Total de registros en los listados paginados */
  count?: number;
}

/**
 * Error HTTP tal como lo deja `errorInterceptor`: el `HttpErrorResponse`
 * original más `message` (texto ya traducido para mostrar). En `error` viene el
 * cuerpo que devolvió el backend (`HttpExceptionFilter`).
 */
export interface ApiError {
  status: number;
  message: string;
  error?: Partial<ApiResponse<null>> | null;
}

/**
 * Algunos endpoints responden HTTP 200 con el error en el cuerpo
 * (`{ serverResponseCode: 404, serverResponseMessage: '...' }`), por ejemplo
 * `GET /inventories/:id`, `POST /purchases/edit/:id` y
 * `PATCH /reports/data-types/:id`. Esto detecta ese caso en el `next`.
 */
export const esRespuestaDeError = (
  resp: Partial<ApiResponse> | null | undefined,
): boolean => (resp?.serverResponseCode ?? 200) >= 400;

/** Mensaje del backend si lo hay; si no, el del interceptor o el de respaldo */
export const mensajeDeError = (error: ApiError, respaldo: string): string =>
  error?.error?.serverResponseMessage || error?.message || respaldo;
