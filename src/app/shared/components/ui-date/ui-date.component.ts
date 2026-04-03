import {
  Component,
  Input,
  forwardRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';

@Component({
  selector: 'ta-date',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ui-date.component.html',
  styleUrls: ['./ui-date.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiDateComponent),
      multi: true,
    },
  ],
})
export class UiDateComponent implements ControlValueAccessor {
  @Input() label = '';
  @Input() placeholder = '';
  @Input() name = '';
  @Input() type: 'date' | 'datetime-local' = 'date';
  @Input() displayFormat: 'DD-MMM-YYYY' = 'DD-MMM-YYYY';

  disabled = false;
  value: string = '';

  // Callbacks provided by Angular Forms
  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: any): void {
    if (value instanceof Date) {
      if (this.type === 'datetime-local') {
        const d = value;
        const pad = (n: number) => String(n).padStart(2, '0');
        const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        this.value = local;
      } else {
        this.value = value.toISOString().split('T')[0];
      }
    } else if (typeof value === 'string') {
      if (this.type === 'datetime-local') {
        // Ensure format YYYY-MM-DDTHH:mm
        const parts = value.split('T');
        if (parts.length >= 2) {
          const hm = parts[1].slice(0,5);
          this.value = `${parts[0]}T${hm}`;
        } else {
          this.value = value;
        }
      } else {
        this.value = value ?? '';
      }
    } else {
      this.value = '';
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.onChange(this.value);
    this.onTouched();
  }

  get formattedValue(): string {
    if (!this.value) return '';
    let d: Date | null = null;
    // value could be YYYY-MM-DD or ISO
    const v = this.value;
    if (/^\d{4}-\d{2}-\d{2}/.test(v)) {
      d = new Date(v);
    } else {
      const tryIso = new Date(v);
      if (!isNaN(tryIso.getTime())) d = tryIso;
    }
    if (!d) return this.value;
    const day = String(d.getDate()).padStart(2, '0');
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const mon = monthNames[d.getMonth()];
    const year = d.getFullYear();
    return `${day}-${mon}-${year}`;
  }
}
