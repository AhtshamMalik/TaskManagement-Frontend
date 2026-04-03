import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ta-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.scss'],
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() showFooter = true;
  @Input() closeOnConfirm = false;
  @Input() backdropClosable = false;
  @Input() showSave = true;
  @Input() width = '600px';
  @Output() openChange = new EventEmitter<boolean>();
  @Output() confirm = new EventEmitter<void>();

  close(): void {
    this.open = false;
    this.openChange.emit(this.open);
  }

  onConfirm(): void {
    this.confirm.emit();
    if (this.closeOnConfirm) {
      this.close();
    }
  }

  onBackdropClick(): void {
    if (this.backdropClosable) {
      this.close();
    }
  }
}