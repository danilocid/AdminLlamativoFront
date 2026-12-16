import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { ProductInventory } from '../../../../shared/models/productInventory.model';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Product } from 'src/app/shared/models/product.model';
import { MovementType } from 'src/app/shared/models/inventory.model';
import { TableColumn } from 'src/app/shared/components/simple-table/simple-table.component';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';
import { esCantidadValida } from 'src/app/home/ventas/crear/venta.utils';

@Component({
  standalone: false,
  selector: 'app-new-inventory',
  templateUrl: './newInventory.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [],
})
export class NewInventoryComponent implements OnInit, OnDestroy {
  productsInventory: ProductInventory[] = [];
  products: Product[] = [];
  movementTypes: MovementType[] = [];
  date = new Date();
  productForm!: FormGroup;
  movementForm!: FormGroup;

  columns: TableColumn[] = [
    { key: 'id', label: 'Id', sortable: true },
    { key: 'descripcion', label: 'Descripcion', sortable: true },
    {
      key: 'costo',
      label: 'Costo',
      sortable: true,
      format: (value: any, row: ProductInventory) =>
        new Intl.NumberFormat('es-CL', {
          style: 'currency',
          currency: 'CLP',
          maximumFractionDigits: 0,
        }).format(row.costo_neto + row.costo_imp),
    },
    { key: 'entradas', label: 'Entradas', sortable: true, type: 'number' },
    { key: 'salidas', label: 'Salidas', sortable: true, type: 'number' },
  ];

  /** Producto elegido en el buscador; null hasta elegir uno o tras agregarlo */
  newProduct: ProductInventory | null = null;
  /** true mientras se envía el ajuste: evita guardarlo dos veces */
  guardando = false;
  searchTerm: Subject<string> = new Subject<string>();

  constructor(
    readonly titleService: Title,
    readonly spinner: NgxSpinnerService,
    readonly router: Router,
    readonly alertSV: AlertService,
    readonly api: ApiService,
    readonly fb: FormBuilder,
  ) {
    this.titleService.setTitle('Articulos');
    this.spinner.show();
    this.initializeSearch();
  }

  ngOnInit() {
    this.getProducts('');
    this.productForm = this.fb.group({
      id: [null, [Validators.required]],
      type: ['1', [Validators.required]],
      quantity: [1, [Validators.required, Validators.min(1)]],
    });
    this.movementForm = this.fb.group({
      movementType: [4, [Validators.required]],
      obs: ['', [Validators.required]],
    });

    this.api.get(ApiRequest.getMovimientos).subscribe({
      next: (resp) => {
        if (resp.status === 401 || resp.status === 403) {
          this.router.navigate(['/login']);
          return;
        }
        this.movementTypes = resp.data;
        this.spinner.hide();
      },
      error: (error) => {
        if (error.status === 401 || error.status === 403) {
          this.router.navigate(['/login']);
          return;
        }
        this.spinner.hide();
        this.alertSV.alertBasic('Error', mensajeDeError(error, 'No se pudieron cargar los tipos de movimiento'), 'error');
      },
    });
  }
  initializeSearch() {
    this.searchTerm.pipe(debounceTime(500)).subscribe((term) => {
      this.getProducts(term);
    });
  }
  onSearch(term: string): void {
    this.searchTerm.next(term);
  }
  /** Búsqueda en curso: se cancela al iniciar otra (como switchMap) */
  private busqueda?: Subscription;

  getProducts(term: string) {
    // Si una respuesta vieja llegara después de la nueva, pisaría los
    // resultados del término actual
    this.busqueda?.unsubscribe();
    this.spinner.show();
    const params = {
      param: term ? term : '',
    };
    this.busqueda = this.api.getWithParams(ApiRequest.getArticulos, params).subscribe({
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
  saveInventory() {
    if (this.guardando) {
      return;
    }
    if (this.productsInventory.length === 0) {
      this.alertSV.alertBasic(
        'Error',
        'No hay productos para guardar',
        'warning',
      );
      return;
    }
    let entradas = 0;
    let salidas = 0;
    let costo_neto = 0;
    let costo_imp = 0;
    this.productsInventory.forEach((element) => {
      if (element.entradas > 0) {
        entradas += element.entradas;
      }
      if (element.salidas > 0) {
        salidas += element.salidas;
      }
      // Costo unitario por las unidades movidas (el backend lo recalcula igual)
      const unidades = element.entradas + element.salidas;
      costo_neto += element.costo_neto * unidades;
      costo_imp += element.costo_imp * unidades;
    });
    const body = {
      articulos: this.productsInventory,
      tipo_movimiento: +this.movementForm.value.movementType,
      obs: this.movementForm.value.obs,
      entradas,
      salidas,
      costo_neto,
      costo_imp,
    };

    this.guardando = true;
    this.spinner.show();
    this.api.post(ApiRequest.getAllInventory, body).subscribe({
      next: (resp) => {
        if (resp.status === 401 || resp.status === 403) {
          this.router.navigate(['/login']);
          return;
        }
        this.spinner.hide();
        this.alertSV.alertBasic('Exito', 'Ajuste creado', 'success');
        // `guardando` queda en true hasta recargar: el ajuste ya existe
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      },
      error: (error) => {
        this.guardando = false;
        if (error.status === 401 || error.status === 403) {
          this.router.navigate(['/login']);
          return;
        }
        this.spinner.hide();
        this.alertSV.alertBasic(
          'Error',
          mensajeDeError(error, 'No se pudo guardar el ajuste'),
          'error',
        );
      },
    });
  }

  addCount() {
    const producto = this.newProduct;
    if (!producto || this.productForm.value.id == null) {
      this.alertSV.alertBasic('Aviso', 'Debe seleccionar un producto', 'info');
      return;
    }
    const cantidad = Number(this.productForm.value.quantity);
    if (!esCantidadValida(cantidad)) {
      this.alertSV.alertBasic(
        'Aviso',
        'La cantidad debe ser un número entero mayor o igual a 1',
        'info',
      );
      return;
    }
    const esEntrada = this.productForm.value.type === '1';

    const existente = this.productsInventory.find((x) => x.id === producto.id);
    if (existente) {
      // Un producto lleva solo entradas o solo salidas: el tipo nuevo manda
      if (esEntrada) {
        existente.entradas += cantidad;
        existente.salidas = 0;
      } else {
        existente.salidas += cantidad;
        existente.entradas = 0;
      }
    } else {
      this.productsInventory.push({
        id: producto.id,
        costo_neto: producto.costo_neto,
        costo_imp: producto.costo_imp,
        descripcion: producto.descripcion,
        entradas: esEntrada ? cantidad : 0,
        salidas: esEntrada ? 0 : cantidad,
      });
    }
    this.productsInventory = [...this.productsInventory];

    // Se limpia el producto elegido: un segundo clic en "Guardar" ya no lo
    // vuelve a agregar
    this.newProduct = null;
    this.productForm.reset({ id: null, type: '1', quantity: 1 });
  }
  isValidField(field: string) {
    return (
      this.productForm.controls[field].errors &&
      this.productForm.controls[field].touched
    );
  }

  deleteCount(id: number) {
    this.productsInventory = this.productsInventory.filter((x) => x.id !== id);
  }

  ngOnDestroy(): void {
    this.searchTerm.unsubscribe();
  }

  onChangeProduct() {
    const id = this.productForm.value.id;
    const producto =
      id == null ? undefined : this.products.find((x) => x.id === +id);
    this.newProduct = producto
      ? {
          id: producto.id,
          costo_neto: producto.costo_neto,
          costo_imp: producto.costo_imp,
          descripcion: producto.descripcion,
          entradas: 0,
          salidas: 0,
        }
      : null;
  }
}
