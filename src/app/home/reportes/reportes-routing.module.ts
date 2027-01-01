import { RouterModule, Routes } from '@angular/router';
import { ReporteMensualComponent } from './reporteMensual/reporteMensual.component';
import { NgModule } from '@angular/core';
import { AnnualReportComponent } from './annualReport/annualReport.component';
import { TipoDatosRepotesComponent } from './tipoDatosRepotes/tipoDatosRepotes.component';

const routes: Routes = [
  {
    path: '',
    component: ReporteMensualComponent,
  },
  {
    path: 'anual',
    component: AnnualReportComponent,
  },
  {
    path: 'tipos-datos',
    component: TipoDatosRepotesComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportesRoutingModule {}
