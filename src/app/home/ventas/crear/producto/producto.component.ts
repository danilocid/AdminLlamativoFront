import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Product, ProductCart } from 'src/app/shared/models/product.model';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { NgxSpinnerService } from 'ngx-spinner';
import { AlertService } from 'src/app/shared/services/alert.service';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';
import { esCantidadValida, separarIva } from '../venta.utils';
import { ApiResponse } from 'src/app/shared/models';
@Component({
  standalone: false,
  selector: 'app-producto',
  templateUrl: './producto.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./producto.component.css'],
})
export class ProductoComponent implements OnInit {
  productForm!: FormGroup;
  products: Product[] = [];
  private apiService!: ApiService;
  productsCart: ProductCart[] = [];
  @Output() productChange = new EventEmitter<ProductCart>();
  @Input() type = 'venta';
  params = {};
  stock = false;
  searchTerm: Subject<string> = new Subject<string>();
  productTmp: ProductCart | null = null;
  constructor(
    readonly fb: FormBuilder,
    readonly http: HttpClient,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.initializeSearch();
  }

  ngOnInit() {
    this.productForm = this.fb.group({
      // eslint-disable-next-line no-sparse-arrays
      id: [, Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      price: [0, [Validators.required, Validators.min(0)]],
    });
    if (this.type === 'venta') {
      this.stock = true;
    }
    this.params = this.params + '&all=true';
    this.getProducts('');
  }
  initializeSearch() {
    this.searchTerm.pipe(debounceTime(500)).subscribe((term) => {
      this.getProducts(term);
    });
  }
  /** Búsqueda en curso: se cancela al iniciar otra (como switchMap) */
  private busqueda?: Subscription;

  getProducts(term: string) {
    // Si una respuesta vieja llegara después de la nueva, pisaría los
    // resultados del término actual
    this.busqueda?.unsubscribe();
    this.spinner.show();
    this.apiService = new ApiService(this.http);
    this.params = {
      stock: this.stock,
      param: term ? term : '',
    };
    this.busqueda = this.apiService
      .getWithParams<ApiResponse<{ products: Product[] }>>(
        ApiRequest.getArticulos,
        this.params,
      )
      .subscribe({
        next: (resp) => {
          this.products = resp.data.products;
          this.spinner.hide();
        },
        error: (error) => {
          this.spinner.hide();
          this.alertSV.alertBasic('Error', mensajeDeError(error, 'No se pudieron cargar los artículos'), 'error');
        },
      });
  }
  onSearch(term: string): void {
    this.searchTerm.next(term);
  }

  addProduct() {
    if (!this.productTmp) {
      return;
    }

    let quantity = this.productForm.value.quantity;
    if (!esCantidadValida(quantity)) {
      this.alertSV.alertBasic(
        'Aviso',
        'La cantidad debe ser un número entero mayor o igual a 1',
        'info',
      );
      return;
    }

    const price = this.productForm.value.price;
    if (typeof price !== 'number' || price < 0) {
      this.alertSV.alertBasic(
        'Aviso',
        'El precio debe ser un número mayor o igual a 0',
        'info',
      );
      return;
    }

    // El precio del formulario incluye IVA: se separa en neto + impuesto
    const { neto, impuesto } = separarIva(price);

    if (this.type === 'venta') {
      if (quantity > this.productTmp.stock) {
        quantity = this.productTmp.stock;
      }
      if (quantity < 1) {
        this.alertSV.alertBasic('Aviso', 'El producto no tiene stock', 'info');
        return;
      }

      this.productChange.emit({
        ...this.productTmp,
        venta_neto: neto,
        venta_imp: impuesto,
        quantity: quantity,
      });
    } else {
      this.productChange.emit({
        ...this.productTmp,
        costo_neto: neto,
        costo_imp: impuesto,
        quantity: quantity,
      });
    }

    // Limpiar el producto elegido: si no, se podría volver a agregar
    // con precio 0 después de resetear el formulario
    this.productTmp = null;
    this.productForm.controls['quantity'].setValue(1);
    this.productForm.controls['id'].setValue(null);
    this.productForm.controls['price'].setValue(0);
  }
  onChangeProduct() {
    const seleccionado = this.products.find(
      (product) => product.id === this.productForm.value.id,
    );
    // Si se limpió el selector no queda ningún producto elegido
    this.productTmp = seleccionado
      ? { ...seleccionado, quantity: this.productForm.value.quantity }
      : null;

    if (this.productTmp) {
      if (this.type === 'venta') {
        this.productForm.controls['price'].setValue(
          this.productTmp.venta_imp + this.productTmp.venta_neto,
        );
      } else {
        this.productForm.controls['price'].setValue(
          this.productTmp.costo_imp + this.productTmp.costo_neto,
        );
      }
    }
  }
}
