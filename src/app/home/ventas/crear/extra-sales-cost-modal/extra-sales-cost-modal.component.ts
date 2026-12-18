import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { SaleExtraCost } from 'src/app/shared/models/sale-extra-cost.model';
import { ApiService } from 'src/app/shared/services/ApiService';
import { ApiRequest } from 'src/app/shared/constants';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiResponse } from 'src/app/shared/models';

@Component({
  standalone: false,
  selector: 'app-extra-sales-cost-modal',
  templateUrl: './extra-sales-cost-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./extra-sales-cost-modal.component.css'],
})
export class ExtraSalesCostModalComponent implements OnInit {
  constructor(
    readonly fb: FormBuilder,
    public activeModal: NgbActiveModal,
    readonly spinner: NgxSpinnerService,
    readonly api: ApiService
  ) {}
  extraCostForm!: FormGroup;
  extraCosts: SaleExtraCost[] = [];
  lastExtraCosts: Map<number, number> = new Map();
  @Input() productId?: number;

  ngOnInit() {
    this.extraCostForm = this.fb.group({});
    if (this.productId) {
      this.getLastExtraCostsByProduct();
    } else {
      this.getExtraCosts();
    }
  }

  getLastExtraCostsByProduct() {
    this.api
      .get<ApiResponse<{ id: number; name: string; monto: number }[]>>(
        ApiRequest.getLastExtraCostsByProduct + this.productId,
      )
      .subscribe({
      next: (resp) => {
        if (resp.data) {
          resp.data.forEach((item) => {
            this.lastExtraCosts.set(item.id, item.monto);
          });
        }
        this.getExtraCosts();
      },
      error: () => {
        this.getExtraCosts();
      },
    });
  }

  getExtraCosts() {
    this.spinner.show('modalSpinner');
    this.api.get<ApiResponse<SaleExtraCost[]>>(ApiRequest.getExtraCosts).subscribe({
      next: (resp) => {
        this.extraCosts = resp.data;
        if (this.extraCosts.length === 0) {
          this.spinner.hide('modalSpinner');
          this.activeModal.close();
        } else {
          this.extraCosts.forEach((extraCost) => {
            const lastValue = this.lastExtraCosts.get(extraCost.id) || 0;
            this.extraCostForm.addControl(
              extraCost.id.toString(),
              this.fb.control(lastValue, Validators.required)
            );
          });
        }
        this.spinner.hide('modalSpinner');
      },
      error: () => {
        this.spinner.hide('modalSpinner');
      },
    });
  }

  submit() {
    this.spinner.show('modalSpinner');
    const extraCosts = this.extraCosts.map((extraCost) => {
      return {
        id: extraCost.id,
        name: extraCost.name,
        value: this.extraCostForm.get(extraCost.id.toString())?.value,
      };
    });

    this.activeModal.close(extraCosts);
  }

  isValidField(field: string) {
    return (
      this.extraCostForm.get(field)?.touched &&
      this.extraCostForm.get(field)?.invalid
    );
  }
}
