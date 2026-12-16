/// <reference types="jasmine" />
import { FormControl } from '@angular/forms';
import { normalizarRut, validarRut } from './validaRut';

describe('validarRut', () => {
  const valida = (rut: string) => validarRut(new FormControl(rut));

  it('acepta un RUT con dígito verificador numérico', () => {
    expect(valida('11111111-1')).toBeNull();
  });

  it('acepta un RUT con dígito verificador K, en mayúscula o minúscula', () => {
    expect(valida('10000013-K')).toBeNull();
    expect(valida('10000013-k')).toBeNull();
  });

  it('acepta el RUT con puntos', () => {
    expect(valida('10.000.013-K')).toBeNull();
  });

  it('rechaza un dígito verificador incorrecto', () => {
    expect(valida('11111111-2')).toEqual({ rutInvalido: true });
    expect(valida('11111111-K')).toEqual({ rutInvalido: true });
  });

  it('rechaza un formato inválido', () => {
    expect(valida('11111111')).toEqual({ rutInvalido: true });
    expect(valida('abc-1')).toEqual({ rutInvalido: true });
  });

  it('no valida un campo vacío (lo hace Validators.required)', () => {
    expect(valida('')).toBeNull();
  });
});

describe('normalizarRut', () => {
  it('quita puntos y espacios y pone la K en mayúscula', () => {
    expect(normalizarRut(' 10.000.013-k ')).toBe('10000013-K');
  });
});
