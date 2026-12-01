/// <reference types="jasmine" />
import { esRespuestaDeError, mensajeDeError } from './api-response.model';

describe('esRespuestaDeError', () => {
  it('detecta un error dentro de una respuesta HTTP 200', () => {
    expect(
      esRespuestaDeError({
        serverResponseCode: 404,
        serverResponseMessage: 'Inventory not found',
      }),
    ).toBeTrue();
    expect(esRespuestaDeError({ serverResponseCode: 400 })).toBeTrue();
  });

  it('no marca como error una respuesta exitosa', () => {
    expect(esRespuestaDeError({ serverResponseCode: 200 })).toBeFalse();
    expect(esRespuestaDeError({ serverResponseCode: 201 })).toBeFalse();
  });

  it('trata como exitosa una respuesta sin serverResponseCode', () => {
    expect(esRespuestaDeError({})).toBeFalse();
    expect(esRespuestaDeError(null)).toBeFalse();
  });
});

describe('mensajeDeError', () => {
  it('prioriza el mensaje del backend', () => {
    expect(
      mensajeDeError(
        {
          status: 404,
          message: 'Recurso no encontrado',
          error: { serverResponseMessage: 'Venta ya existe.' },
        },
        'respaldo',
      ),
    ).toBe('Venta ya existe.');
  });

  it('usa el mensaje del interceptor si el backend no envió uno', () => {
    expect(
      mensajeDeError(
        { status: 0, message: 'No se pudo conectar con el servidor', error: null },
        'respaldo',
      ),
    ).toBe('No se pudo conectar con el servidor');
  });

  it('usa el respaldo si no hay ningún mensaje', () => {
    expect(mensajeDeError({ status: 500, message: '' }, 'respaldo')).toBe(
      'respaldo',
    );
  });
});
