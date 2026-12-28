import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';
import { FinancesRoutingModule } from './finances-routing.module';
import { AccountsComponent } from './accounts/accounts.component';
import { AccountFormComponent } from './account-form/account-form.component';
import { MovementsComponent } from './movements/movements.component';
import { MovementFormComponent } from './movement-form/movement-form.component';
import { CategoriesComponent } from './categories/categories.component';
import { PaymentMethodsComponent } from './payment-methods/payment-methods.component';
import { MlReleasesComponent } from './ml-releases/ml-releases.component';
import { ReceivablesComponent } from './receivables/receivables.component';

@NgModule({
  imports: [
    CommonModule,
    FinancesRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
  ],
  declarations: [
    AccountsComponent,
    AccountFormComponent,
    MovementsComponent,
    MovementFormComponent,
    CategoriesComponent,
    PaymentMethodsComponent,
    MlReleasesComponent,
    ReceivablesComponent,
  ],
})
export class FinancesModule {}
