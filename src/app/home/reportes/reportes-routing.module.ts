import { Router, RouterModule, Routes } from '@angular/router';
import { ReporteMensualComponent } from './reporteMensual/reporteMensual.component';
import { inject, NgModule } from '@angular/core';
import { isAnnualReportAvailable } from 'src/app/shared/utils/annual-report.util';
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
    // Fuera de enero, la dirección directa lleva al reporte mensual
    canActivate: [
      () =>
        isAnnualReportAvailable() || inject(Router).parseUrl('/reportes'),
    ],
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
