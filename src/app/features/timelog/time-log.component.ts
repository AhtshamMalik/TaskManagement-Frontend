import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiButtonComponent } from '../../shared/components/ui-button/ui-button.component';
import { GridComponent } from '../../shared/components/ui-grid/grid.component';
import { ModalComponent } from '../../shared/components/ui-modal/modal.component';
import { TimeLogPopupComponent } from './time-log-popup/time-log-popup.component';
import { TimeLogService, TimeLogEntry } from './time-log.service';

@Component({
  selector: 'app-time-log',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    UiButtonComponent,
    GridComponent,
    ModalComponent,
    TimeLogPopupComponent
  ],
  templateUrl: './time-log.component.html',
  styleUrls: ['./time-log.component.scss']
})
export class TimeLogComponent implements OnInit {
  timeLogSummary: any[] = [];
  isPopupVisible = false;
  isDetailView = false;
  selectedDate: string = '';

  // Grid configuration for time log summary
  gridColumns: any = [
    { field: 'date', header: 'Date', type: 'text', width: '60%' },
    { field: 'totalWorkedHours', header: 'Total Hours', type: 'text', width: '30%' },
    { field: 'viewDetail', header: 'View Detail', type: 'action', actions: ['detail'], width: '10%' }
  ];

  constructor(private timeLogService: TimeLogService) { }

  ngOnInit(): void {
    this.loadTimeLogs();
  }

  loadTimeLogs(): void {
    this.timeLogService.getUserSummary().subscribe(
      (summary) => {
        this.timeLogSummary = summary.map(item => ({
          ...item,
          date: this.formatDate(new Date(item.date))
        }));
      },
      (error) => {
        console.error('Error loading time log summary:', error);
      }
    );
  }

  formatDate(date: Date): string {
    if (!date) return '';
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  openAddLogPopup(): void {
    // Reset detail view flag for add mode
    this.isDetailView = false;
    this.selectedDate = '';
    this.isPopupVisible = true;
  }

  closePopup(): void {
    this.isPopupVisible = false;
    // Reset detail view flag when closing
    this.isDetailView = false;
    this.selectedDate = '';
  }

  onViewDetail(row: any): void {
    // Handle view detail action
    console.log('Viewing details for:', row);
    
    // Store the selected date
    this.selectedDate = row.date;
    
    // Set flag to indicate detail view mode
    this.isDetailView = true;
    
    // Open the popup
    this.isPopupVisible = true;
  }

  onActionClick(event: { action: string, row: any }): void {
    if (event.action === 'viewDetail') {
      this.onViewDetail(event.row);
    }
  }

  onSaveTimeLog(timeLogEntry: any): void {
    // Save the time log entry to the service
    console.log('Saving time log:', timeLogEntry);
    
    // Create proper time log entry structure
    const newTimeLog = {
      userId: 1, // In real app, get from auth service
      date: timeLogEntry.date,
      details: timeLogEntry.details
    };
    
    // Call the service to save via API
    this.timeLogService.addTimeLog(newTimeLog).subscribe(
      (response) => {
        console.log('Time log saved successfully:', response);
        
        // Refresh the time logs list
        this.loadTimeLogs();
        
        // Close the popup
        this.closePopup();
      },
      (error) => {
        console.error('Error saving time log:', error);
        // In real app, show error message to user
      }
    );
  }
}