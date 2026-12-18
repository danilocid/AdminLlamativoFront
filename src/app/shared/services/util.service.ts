import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class UtilService {
  constructor(readonly router: Router) {}

  /**
   * Navega a una Ruta Especifica dentro del proyecto
   * @param path Ruta a la cual se desea Navegar
   */
  public navigateToPath(path: string): Promise<boolean> {
    if (path === '') {
      path = '/404';
    }
    return this.router.navigate([path]);
  }
}
