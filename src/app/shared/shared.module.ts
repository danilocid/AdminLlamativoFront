import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { AlertModalComponent } from './components/alert-modal/alert-modal.component';
import { SimpleTableComponent } from './components/simple-table/simple-table.component';
import { DateRangePickerComponent } from './components/date-range-picker/date-range-picker.component';

@NgModule({
  declarations: [
    AlertModalComponent,
    SimpleTableComponent,
    DateRangePickerComponent,
  ],
  imports: [CommonModule, NgbModule, FormsModule],
  exports: [
    AlertModalComponent,
    NgbModule,
    SimpleTableComponent,
    DateRangePickerComponent,
  ],
})
export class SharedModule {}
