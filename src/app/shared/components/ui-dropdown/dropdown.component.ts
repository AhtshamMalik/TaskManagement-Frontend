import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DropdownItem {
  label: string;
  value: any;
}

@Component({
  selector: 'ta-dropdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dropdown.component.html',
  styleUrls: ['./dropdown.component.scss'],
})
export class DropdownComponent {
  @Input() label = '';
  @Input() placeholder = 'Select';
  @Input() items: DropdownItem[] = [];
  @Input() disabled = false;
  @Input() selectedValue: any = null;

  @Output() select = new EventEmitter<any>();

  open = false;

  get displayLabel(): string {
    const selected = this.items.find(i => i.value === this.selectedValue);
    return selected ? selected.label : this.placeholder;
  }

  toggle(): void {
    if (this.disabled) return;
    this.open = !this.open;
  }

  choose(item: DropdownItem): void {
    this.select.emit(item.value);
    this.open = false;
  }
}
