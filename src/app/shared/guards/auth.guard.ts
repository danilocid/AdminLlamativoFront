import { Injectable } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Deja pasar solo con un token vigente; si no, redirige al login. Antes
 * `authVerification()` devolvía un Observable (nunca null) y el guard siempre
 * dejaba pasar.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthGuard {
  constructor(
    readonly authSV: AuthService,
    private readonly router: Router,
  ) {}

  canActivate(): boolean | UrlTree {
    return this.verificarSesion();
  }

  canMatch(): boolean | UrlTree {
    return this.verificarSesion();
  }

  private verificarSesion(): boolean | UrlTree {
    return this.authSV.tieneSesionValida()
      ? true
      : this.router.createUrlTree(['/login']);
  }
}
