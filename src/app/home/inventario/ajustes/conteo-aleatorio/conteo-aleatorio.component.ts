import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { AlertService } from 'src/app/shared/services/alert.service';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Product } from 'src/app/shared/models/product.model';
import { sinAlertaGlobal } from 'src/app/shared/interceptors/error.interceptor';
import { mensajeDeError } from 'src/app/shared/models/api-response.model';
import { ApiResponse } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-conteo-aleatorio',
  templateUrl: './conteo-aleatorio.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: [],
})
export class ConteoAleatorioComponent implements OnInit {
  product: Product | null = null;
  loading = false;
  submitting = false;
  countForm!: FormGroup;
  lastResult: {
    adjustmentCreated: boolean;
    diff: number;
    message: string;
  } | null = null;

  constructor(
    readonly titleService: Title,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
    readonly api: ApiService,
    readonly fb: FormBuilder,
  ) {
    this.titleService.setTitle('Conteo Aleatorio');
  }

  ngOnInit(): void {
    this.countForm = this.fb.group({
      stock_counted: [null, [Validators.required, Validators.min(0)]],
    });
    this.loadNextProduct();
  }

  loadNextProduct(): void {
    this.loading = true;
    this.lastResult = null;
    this.countForm.reset();
    this.spinner.show();

    // 404 = no quedan productos por contar: lo avisa el componente, no el interceptor
    this.api
      .get<ApiResponse<Product>>(ApiRequest.getRandomCount, {
        context: sinAlertaGlobal(),
      })
      .subscribe({
      next: (resp) => {
        this.spinner.hide();
        this.loading = false;
        if (resp.serverResponseCode === 200) {
          this.product = resp.data;
        } else {
          this.product = null;
          this.alertSV.alertBasic(
            'Sin productos',
            resp.serverResponseMessage,
            'info',
          );
        }
      },
      error: (error) => {
        this.spinner.hide();
        this.loading = false;
        this.product = null;
        if (error.status === 404) {
          this.alertSV.alertBasic(
            'Sin productos',
            mensajeDeError(error, 'No hay productos pendientes de contar'),
            'info',
          );
          return;
        }
        this.alertSV.alertBasic(
          'Error',
          mensajeDeError(error, 'No se pudo obtener el producto'),
          'error',
        );
      },
    });
  }

  submit(): void {
    if (this.countForm.invalid || !this.product) return;

    const stockCounted: number = +this.countForm.value.stock_counted;
    const diff = stockCounted - this.product.stock;

    this.submitting = true;
    this.spinner.show();

    this.api
      // El backend devuelve adjustmentCreated junto a data (el ajuste creado)
      .post<ApiResponse<unknown> & { adjustmentCreated: boolean }>(
        ApiRequest.postRandomCount,
        {
        product_id: this.product.id,
        stock_counted: stockCounted,
        },
      )
      .subscribe({
        next: (resp) => {
          this.spinner.hide();
          this.submitting = false;
          if (resp.serverResponseCode === 200) {
            this.lastResult = {
              adjustmentCreated: resp.adjustmentCreated,
              diff,
              message: resp.serverResponseMessage,
            };
            this.product = null;
            this.countForm.reset();
          } else {
            this.alertSV.alertBasic(
              'Error',
              resp.serverResponseMessage,
              'error',
            );
          }
        },
        error: (error) => {
          this.spinner.hide();
          this.submitting = false;
          this.alertSV.alertBasic(
            'Error',
            mensajeDeError(error, 'No se pudo registrar el conteo'),
            'error',
          );
        },
      });
  }

  skip(): void {
    this.loadNextProduct();
  }
}
