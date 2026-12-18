import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Product, ProductCart } from 'src/app/shared/models/product.model';
import { AlertService } from 'src/app/shared/services/alert.service';
import {
  agregarAlCarrito,
  calcularTotalCarrito,
  quitarDelCarrito,
} from './venta.utils';

@Component({
  standalone: false,
  selector: 'app-crear',
  templateUrl: './crear.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./crear.component.css'],
})
export class CrearComponent implements OnInit {
  products: Product[] = [];
  productsCart: ProductCart[] = [];
  sidePanel = 'Productos';
  total = 0;

  constructor(readonly titleService: Title, readonly alertSV: AlertService) {
    this.titleService.setTitle('Agregar venta');
  }

  ngOnInit() {
    this.titleService.setTitle('Agregar venta');
  }
  addProduct(product: ProductCart) {
    this.productsCart = agregarAlCarrito(this.productsCart, product);
    this.calcTotal();
  }
  removeProduct(product: ProductCart) {
    this.productsCart = quitarDelCarrito(this.productsCart, product);
    this.calcTotal();
  }

  cancel() {
    this.alertSV.verificationAlertWithFunction(
      'Cancelar venta',
      '¿Está seguro que desea cancelar la venta?',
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
    this.total = calcularTotalCarrito(this.productsCart);
  }

  changeFunctionalityToPayment() {
    if (this.productsCart.length > 0) {
      this.sidePanel = 'Pago';
    } else {
      this.alertSV.alertBasic(
        'Alerta',
        'Debe agregar un producto al menos',
        'info'
      );
    }
  }
  canSell() {
    return this.productsCart.length > 0;
  }
}
