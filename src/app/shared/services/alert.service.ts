import { Injectable } from '@angular/core';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import {
  AlertModalComponent,
  AlertModalData,
} from '../components/alert-modal/alert-modal.component';

@Injectable({
  providedIn: 'root',
})
export class AlertService {
  /** Alerta de error abierta, para no apilar una segunda encima */
  private alertaErrorAbierta?: {
    ref: NgbModalRef;
    resultado: Promise<boolean>;
  };

  constructor(private modalService: NgbModal) {}

  /**
   * Alerta básica para mostrar información
   * @param title Título del Alert
   * @param message Mensaje del Alert
   * @param type Tipo de alert a mostrar 'success' | 'error' | 'warning' | 'info' | 'question'
   */
  public alertBasic(
    title: string,
    message: string,
    type: 'success' | 'error' | 'warning' | 'info' | 'question'
  ): Promise<boolean> {
    const autoClose = type === 'success' || type === 'info';

    // Un mismo error suele avisarse dos veces: el interceptor HTTP muestra su
    // alerta y el componente la suya. Con una alerta de error ya abierta, la
    // nueva reemplaza su texto (la del componente es la más específica) en vez
    // de abrir un segundo modal encima.
    if (type === 'error' && this.alertaErrorAbierta) {
      const { ref, resultado } = this.alertaErrorAbierta;
      ref.componentInstance.data = {
        ...ref.componentInstance.data,
        title,
        message,
      };
      return resultado;
    }

    const modalRef: NgbModalRef = this.modalService.open(AlertModalComponent, {
      centered: true,
      backdrop: false,
      keyboard: true,
      size: 'md',
      windowClass: 'alert-modal-window',
      animation: false,
    });

    const data: AlertModalData = {
      title,
      message,
      type,
      confirmText: 'Aceptar',
      showCancel: false,
      autoClose,
      autoCloseSeconds: 5,
    };

    modalRef.componentInstance.data = data;

    const resultado = modalRef.result
      .then(
        (result) => !!result,
        () => false
      )
      .finally(() => {
        if (this.alertaErrorAbierta?.ref === modalRef) {
          this.alertaErrorAbierta = undefined;
        }
      });

    if (type === 'error') {
      this.alertaErrorAbierta = { ref: modalRef, resultado };
    }

    return resultado;
  }

  /**
   * Alerta de verificación con función a ejecutar
   * @param title Título del Alert
   * @param message Mensaje del Alert
   * @param confirmText Texto del botón de confirmación
   * @param type Tipo de alert a mostrar
   * @param functionToExecute Función a ejecutar si se confirma
   */
  public alertVerification(
    title: string,
    message: string,
    confirmText: string,
    type: 'success' | 'error' | 'warning' | 'info' | 'question',
    functionToExecute: () => void
  ): Promise<void> {
    const modalRef: NgbModalRef = this.modalService.open(AlertModalComponent, {
      centered: true,
      backdrop: false,
      keyboard: true,
      size: 'md',
      windowClass: 'alert-modal-window',
      animation: false,
    });

    const data: AlertModalData = {
      title,
      message,
      type,
      confirmText,
      showCancel: false,
    };

    modalRef.componentInstance.data = data;

    return modalRef.result.then(
      (result) => {
        if (result) {
          functionToExecute();
        }
      },
      () => {
        // Modal dismissed - no action needed
      }
    );
  }

  /**
   * Alerta de verificación con botones de confirmar y cancelar
   * @param title Título del Alert
   * @param message Mensaje del Alert
   * @param confirmText Texto del botón de confirmación
   * @param cancelText Texto del botón de cancelación
   * @param type Tipo de alert a mostrar
   * @param functionToExecute Función a ejecutar si se confirma
   */
  public verificationAlertWithFunction(
    title: string,
    message: string,
    confirmText: string,
    cancelText: string,
    type: 'success' | 'error' | 'warning' | 'info' | 'question',
    functionToExecute: () => void
  ): Promise<void> {
    const modalRef: NgbModalRef = this.modalService.open(AlertModalComponent, {
      centered: true,
      backdrop: false,
      keyboard: true,
      size: 'md',
      windowClass: 'alert-modal-window',
      animation: false,
    });

    const data: AlertModalData = {
      title,
      message,
      type,
      confirmText,
      cancelText,
      showCancel: true,
    };

    modalRef.componentInstance.data = data;

    return modalRef.result.then(
      (result) => {
        if (result) {
          functionToExecute();
        }
      },
      () => {
        // Modal dismissed/cancelled - no action needed
      }
    );
  }

  /**
   * Método de conveniencia para confirmación simple
   * @param title Título del modal
   * @param message Mensaje del modal
   * @param confirmText Texto del botón de confirmación
   * @param cancelText Texto del botón de cancelación
   */
  public confirm(
    title: string,
    message: string,
    confirmText: string = 'Confirmar',
    cancelText: string = 'Cancelar'
  ): Promise<boolean> {
    const modalRef: NgbModalRef = this.modalService.open(AlertModalComponent, {
      centered: true,
      backdrop: false,
      keyboard: true,
      size: 'md',
      windowClass: 'alert-modal-window',
      animation: false,
    });

    const data: AlertModalData = {
      title,
      message,
      type: 'question',
      confirmText,
      cancelText,
      showCancel: true,
    };

    modalRef.componentInstance.data = data;

    return modalRef.result.then(
      (result) => !!result,
      () => false
    );
  }
}
