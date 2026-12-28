import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import {
  ApiResponse,
  CategoryType,
  MovementCategory,
  mensajeDeError,
} from 'src/app/shared/models';
import { ApiService } from 'src/app/shared/services/ApiService';
import { AlertService } from 'src/app/shared/services/alert.service';

interface CategoryForm {
  id: number | null;
  nombre: string;
  tipo: CategoryType;
  activa: boolean;
}

/** Categorías de ingresos y egresos (sueldos, arriendo, intereses, ...) */
@Component({
  standalone: false,
  selector: 'app-categories',
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './categories.component.html',
})
export class CategoriesComponent implements OnInit {
  categories: MovementCategory[] = [];
  form: CategoryForm = this.emptyForm();

  readonly groups: { type: CategoryType; title: string; color: string }[] = [
    { type: 'ingreso', title: 'Ingresos', color: 'success' },
    { type: 'egreso', title: 'Egresos', color: 'danger' },
  ];

  constructor(
    readonly titleService: Title,
    readonly api: ApiService,
    readonly spinner: NgxSpinnerService,
    readonly alertSV: AlertService,
  ) {
    this.titleService.setTitle('Finanzas - Categorías');
  }

  ngOnInit(): void {
    this.load();
  }

  byType(type: CategoryType): MovementCategory[] {
    return this.categories.filter((c) => c.tipo === type);
  }

  load(): void {
    this.spinner.show();
    this.api
      .get<ApiResponse<MovementCategory[]>>(ApiRequest.financeCategories)
      .subscribe({
        next: (resp) => {
          this.categories = resp.data;
          this.spinner.hide();
        },
        error: () => this.spinner.hide(),
      });
  }

  edit(category: MovementCategory): void {
    this.form = {
      id: category.id,
      nombre: category.nombre,
      tipo: category.tipo,
      activa: Boolean(category.activa),
    };
  }

  cancel(): void {
    this.form = this.emptyForm();
  }

  save(): void {
    const name = this.form.nombre.trim();
    if (!name) {
      this.alertSV.alertBasic('Atención', 'Indica un nombre.', 'warning');
      return;
    }
    const body = { nombre: name, tipo: this.form.tipo, activa: this.form.activa };
    const request = this.form.id
      ? this.api.put<ApiResponse<MovementCategory>>(
          `${ApiRequest.financeCategories}/${this.form.id}`,
          body,
        )
      : this.api.post<ApiResponse<MovementCategory>>(
          ApiRequest.financeCategories,
          body,
        );

    this.spinner.show();
    request.subscribe({
      next: (resp) => {
        this.spinner.hide();
        this.alertSV.alertBasic('Éxito', resp.serverResponseMessage, 'success');
        this.form = this.emptyForm();
        this.load();
      },
      error: (err) => {
        this.spinner.hide();
        this.alertSV.alertBasic(
          'Error',
          mensajeDeError(err, 'No se pudo guardar la categoría'),
          'error',
        );
      },
    });
  }

  private emptyForm(): CategoryForm {
    return { id: null, nombre: '', tipo: 'egreso', activa: true };
  }
}
