import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface GridColumn {
  field: string;
  header: string;
  width?: string;
  sortable?: boolean;
  type?: 'text' | 'action';
  actions?: ('edit' | 'delete' | 'detail')[];
  visible?: boolean;
}

@Component({
  selector: 'ta-grid',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './grid.component.html',
  styleUrls: ['./grid.component.scss'],
})
export class GridComponent {
  @Input() columns: GridColumn[] = [];
  @Input() items: any[] | null = [];
  @Input() pageSize: number = 10;
  @Output() rowClick = new EventEmitter<any>();
  @Output() sortChange = new EventEmitter<{ field: string; dir: number }>();
  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() detail = new EventEmitter<any>();
  @Output() pageChange = new EventEmitter<{ pageIndex: number; pageSize: number }>();

  sortField?: string;
  sortDir = 0; // 1 = asc, -1 = desc, 0 = none
  currentPage = 0;

  get sortedItems(): any[] {
    if (!this.sortField || this.sortDir === 0) return this.items ?? [];
    const arr = [...(this.items ?? [])];
    arr.sort((a, b) => {
      const va = a?.[this.sortField!];
      const vb = b?.[this.sortField!];
      if (va == vb) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return (va > vb ? 1 : -1) * this.sortDir;
    });
    return arr;
  }

  get pagedItems(): any[] {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.sortedItems.slice(startIndex, endIndex);
  }

  get displayedItems(): any[] {
    return this.pagedItems;
  }

  get totalPages(): number {
    if (!this.items) return 0;
    return Math.ceil(this.items.length / this.pageSize);
  }

  get effectiveColumns(): GridColumn[] {
    if (this.columns && this.columns.length) return this.columns.filter(col => col.visible !== false);
    const first = (this.items ?? [])[0];
    if (!first) return [];
    return Object.keys(first).map(key => ({ field: key, header: this.formatHeader(key) }));
  }

  getCellValue(item: any, field: string): any {
    // Try exact match first
    if (item && field in item) {
      const raw = item[field];
      if (this.isDateField(field)) {
        return this.formatDateValue(raw);
      }
      return raw;
    }

    // Try case-insensitive variations
    const lowerField = field.toLowerCase();
    for (const key of Object.keys(item || {})) {
      if (key.toLowerCase() === lowerField) {
        const raw = item[key];
        if (this.isDateField(field)) {
          return this.formatDateValue(raw);
        }
        return raw;
      }
    }

    // Special handling for ID fields
    if (lowerField === 'projectid' || lowerField === 'id') {
      const possibleFields = ['ProjectId', 'projectId', 'id', 'ID', 'project_id', 'project-id'];
      for (const possibleField of possibleFields) {
        if (item && possibleField in item) {
          console.log(`Grid: Found ${possibleField} for field ${field}:`, item[possibleField]);
          return item[possibleField];
        }
      }
    }

    console.log(`Grid: No value found for field ${field} in item:`, item);
    return undefined;
  }

  private isDateField(field: string): boolean {
    const f = field.toLowerCase();
    return (
      f.includes('date') ||
      f.endsWith('on') || // createdOn, modifiedOn
      f.endsWith('at') || // createdAt
      f === 'due' || f === 'dueDate' || f === 'endDate' || f === 'startDate'
    );
  }

  private formatDateValue(value: any): string {
    if (!value) return '';
    let d: Date | null = null;
    if (value instanceof Date) {
      d = value;
    } else if (typeof value === 'string') {
      // Try ISO or yyyy-mm-dd
      const iso = new Date(value);
      if (!isNaN(iso.getTime())) d = iso;
      else {
        // Try parsing milliseconds or numeric timestamp
        const num = Number(value);
        if (!isNaN(num)) {
          const ts = new Date(num);
          if (!isNaN(ts.getTime())) d = ts;
        }
      }
    } else if (typeof value === 'number') {
      const ts = new Date(value);
      if (!isNaN(ts.getTime())) d = ts;
    }
    if (!d) return String(value);
    const day = String(d.getDate()).padStart(2, '0');
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const mon = monthNames[d.getMonth()];
    const year = d.getFullYear();
    return `${day}-${mon}-${year}`;
  }

  private formatHeader(key: string): string {
    const spaced = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-]+/g, ' ');
    return spaced.replace(/(^|\s)\S/g, s => s.toUpperCase());
  }

  toggleSort(col: GridColumn): void {
    if (!col.sortable) return;
    if (this.sortField !== col.field) {
      this.sortField = col.field;
      this.sortDir = 1;
    } else {
      this.sortDir = this.sortDir === 1 ? -1 : this.sortDir === -1 ? 0 : 1;
      if (this.sortDir === 0) this.sortField = undefined;
    }
    this.sortChange.emit({ field: this.sortField ?? '', dir: this.sortDir });
    // Reset to first page when sorting changes
    this.currentPage = 0;
  }

  onRowClick(item: any): void {
    this.rowClick.emit(item);
  }

  onEdit(item: any, event: Event): void {
    event.stopPropagation();
    this.edit.emit(item);
  }

  onDelete(item: any, event: Event): void {
    event.stopPropagation();
    this.delete.emit(item);
  }

  onDetail(item: any, event: Event): void {
    event.stopPropagation();
    this.detail.emit(item);
  }

  hasAction(col: GridColumn, action: string): boolean {
    if (col.actions) {
      return col.actions.includes(action as any);
    }
    // Default for backward compatibility
    if (col.type === 'action') {
      return action === 'edit' || action === 'delete';
    }
    return false;
  }

  // Pagination methods
  goToPage(pageIndex: number): void {
    if (pageIndex >= 0 && pageIndex < this.totalPages) {
      this.currentPage = pageIndex;
      this.pageChange.emit({ pageIndex: this.currentPage, pageSize: this.pageSize });
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.goToPage(this.currentPage + 1);
    }
  }

  prevPage(): void {
    if (this.currentPage > 0) {
      this.goToPage(this.currentPage - 1);
    }
  }

  onPageSizeChange(newPageSize: number): void {
    this.pageSize = newPageSize;
    this.currentPage = 0; // Reset to first page
    this.pageChange.emit({ pageIndex: this.currentPage, pageSize: this.pageSize });
  }

  get pageNumbers(): number[] {
    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(0, this.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(this.totalPages - 1, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(0, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  getSelectedValue(event: Event): number {
    const target = event.target as HTMLSelectElement;
    return parseInt(target.value, 10);
  }
}