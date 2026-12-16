/// <reference types="jasmine" />
import { Router, UrlTree } from '@angular/router';
import { AuthGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('AuthGuard', () => {
  let authSV: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;
  let guard: AuthGuard;
  const alLogin = {} as UrlTree;

  beforeEach(() => {
    authSV = jasmine.createSpyObj<AuthService>('AuthService', [
      'tieneSesionValida',
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['createUrlTree']);
    router.createUrlTree.and.returnValue(alLogin);
    guard = new AuthGuard(authSV, router);
  });

  it('deja pasar con una sesión válida', () => {
    authSV.tieneSesionValida.and.returnValue(true);

    expect(guard.canActivate()).toBeTrue();
    expect(guard.canMatch()).toBeTrue();
  });

  it('sin sesión válida redirige al login', () => {
    authSV.tieneSesionValida.and.returnValue(false);

    expect(guard.canActivate()).toBe(alLogin);
    expect(guard.canMatch()).toBe(alLogin);
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
  });
});
