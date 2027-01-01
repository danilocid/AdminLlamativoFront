import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { ApiRequest } from 'src/app/shared/constants';
import { AnnualReport, ApiResponse } from 'src/app/shared/models';
import { ApiService } from 'src/app/shared/services/ApiService';
import { PdfGeneratorService } from 'src/app/shared/services/pdf-generator.service';
import {
  AnnualSection,
  buildAnnualSections,
} from 'src/app/shared/utils/annual-report.util';
import packageJson from '../../../../../package.json';

/** Resumen de un año comparado con los dos anteriores */
@Component({
  standalone: false,
  selector: 'app-annual-report',
  templateUrl: './annualReport.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class AnnualReportComponent implements OnInit {
  readonly currentYear = new Date().getFullYear();
  yearList: number[] = [];
  /** Año del selector: el que pide la URL (`?anio=`) o el último cerrado */
  selectedYear = this.currentYear - 1;
  /** Año del reporte en pantalla (null: todavía no hay) */
  reportYear: number | null = null;
  sections: AnnualSection[] = [];

  constructor(
    private readonly titleService: Title,
    private readonly spinner: NgxSpinnerService,
    private readonly apiService: ApiService,
    private readonly pdfGenerator: PdfGeneratorService,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.titleService.setTitle('Reporte anual');
    for (let year = 2023; year <= this.currentYear; year++) {
      this.yearList.push(year);
    }
    const requested = Number(this.route.snapshot.queryParamMap.get('anio'));
    if (this.yearList.includes(requested)) {
      this.selectedYear = requested;
    }
    this.loadReport();
  }

  loadReport(): void {
    const year = this.selectedYear;
    this.sections = [];
    this.reportYear = null;
    this.spinner.show();

    this.apiService
      .get<ApiResponse<AnnualReport>>(`${ApiRequest.getAnnualReport}/${year}`)
      .subscribe({
        next: ({ data }) => {
          this.sections = buildAnnualSections(data);
          this.reportYear = data.year;
          this.spinner.hide();
        },
        // El interceptor ya muestra el error
        error: () => this.spinner.hide(),
      });
  }

  generatePdf(): void {
    if (this.reportYear === null) return;
    this.pdfGenerator.generateAnnualReportPdf(
      this.reportYear,
      this.sections,
      packageJson.version,
    );
  }
}
