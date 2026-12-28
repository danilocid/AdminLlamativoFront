import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  standalone: false,
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent {
  /**
   * Submenús abiertos o cerrados a mano. El treeview de AdminLTE no sirve
   * acá: engancha sus clics en el evento `load` de la página, antes de que
   * Angular dibuje el sidebar, así que los submenús no respondían.
   */
  private readonly toggledMenus: Record<string, boolean> = {};

  constructor(readonly router: Router) {}

  public isActive(base: string): boolean {
    return this.router.url.includes(`/${base}`);
  }

  /** Abierto si se abrió a mano o, si no se ha tocado, si su ruta está activa */
  public isMenuOpen(base: string): boolean {
    return this.toggledMenus[base] ?? this.isActive(base);
  }

  public toggleMenu(base: string): void {
    this.toggledMenus[base] = !this.isMenuOpen(base);
  }
}
