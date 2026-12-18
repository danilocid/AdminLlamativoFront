import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Product, ProductCart } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';

@Component({
  standalone: false,
  selector: 'app-agregar-recepcion',
  templateUrl: './agregarRecepcion.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./agregarRecepcion.component.css'],
})
export class AgregarRecepcionComponent {
  products: Product[] = [];
  productsCart: ProductCart[] = [];
  sidePanel = 'Productos';
  total = 0;

  constructor(readonly titleService: Title, readonly alertSV: AlertService) {
    this.titleService.setTitle('Agregar recepcion');
  }

  /**
   * Agrega un producto a la recepción. Si ya está en el carrito se suman las
   * cantidades en la misma línea (antes quedaban dos líneas del mismo
   * producto) y se usa el costo recién ingresado. A diferencia de las ventas,
   * no se limita por stock: una recepción lo aumenta.
   */
  addProduct(product: ProductCart) {
    const existente = this.productsCart.find(
      (p) => p.id.toString() === product.id.toString()
    );

    this.productsCart = existente
      ? this.productsCart.map((p) =>
          p === existente
            ? { ...product, quantity: p.quantity + product.quantity }
            : p
        )
      : [...this.productsCart, { ...product }];

    this.calcTotal();
  }
  removeProduct(product: ProductCart) {
    this.productsCart = this.productsCart.filter(
      (p) => p.id.toString() !== product.id.toString()
    );
    this.calcTotal();
  }

  cancel() {
    this.alertSV.verificationAlertWithFunction(
      'Cancelar venta',
      '¿Está seguro que desea cancelar la recepcion?',
      'Si',
      'No',
      'warning',
      () => {
        // Vacía el carrito y vuelve al buscador (antes se recargaba la página)
        this.productsCart = [];
        this.total = 0;
        this.sidePanel = 'Productos';
      }
    );
  }
  calcTotal() {
    this.total = 0;
    this.productsCart.forEach((p) => {
      this.total += (p.costo_neto + p.costo_imp) * p.quantity;
    });
  }

  changeFunctionalityToPayment() {
    if (this.productsCart.length > 0) {
      this.sidePanel = 'Finalizar';
    } else {
      this.alertSV.alertBasic(
        'Alerta',
        'Debe agregar un producto al menos',
        'info'
      );
    }
  }
  canSell() {
    if (this.productsCart.length > 0) {
      return true;
    } else {
      return false;
    }
  }
}
