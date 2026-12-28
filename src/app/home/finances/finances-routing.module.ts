import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AccountsComponent } from './accounts/accounts.component';
import { MovementsComponent } from './movements/movements.component';
import { CategoriesComponent } from './categories/categories.component';
import { PaymentMethodsComponent } from './payment-methods/payment-methods.component';
import { MlReleasesComponent } from './ml-releases/ml-releases.component';
import { ReceivablesComponent } from './receivables/receivables.component';

// Las URLs quedan en español, como el resto del menú (/finanzas/...)
const routes: Routes = [
  { path: '', component: AccountsComponent },
  { path: 'movimientos', component: MovementsComponent },
  { path: 'categorias', component: CategoriesComponent },
  { path: 'por-cobrar', component: ReceivablesComponent },
  { path: 'por-liberar', component: MlReleasesComponent },
  { path: 'medios-de-pago', component: PaymentMethodsComponent },
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FinancesRoutingModule {}
