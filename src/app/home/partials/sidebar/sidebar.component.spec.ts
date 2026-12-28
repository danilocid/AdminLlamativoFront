import { Router } from '@angular/router';
import { SidebarComponent } from './sidebar.component';

describe('SidebarComponent', () => {
  const crear = (url: string) =>
    new SidebarComponent({ url } as unknown as Router);

  it('abre el submenú de la ruta activa', () => {
    const sidebar = crear('/finanzas/movimientos');
    expect(sidebar.isMenuOpen('finanzas')).toBeTrue();
    expect(sidebar.isMenuOpen('inventario')).toBeFalse();
  });

  it('abre y cierra un submenú con clics', () => {
    const sidebar = crear('/ventas');
    sidebar.toggleMenu('finanzas');
    expect(sidebar.isMenuOpen('finanzas')).toBeTrue();
    sidebar.toggleMenu('finanzas');
    expect(sidebar.isMenuOpen('finanzas')).toBeFalse();
  });

  it('permite cerrar el submenú de la ruta activa', () => {
    const sidebar = crear('/inventario/ajustes');
    sidebar.toggleMenu('inventario');
    expect(sidebar.isMenuOpen('inventario')).toBeFalse();
  });
});
