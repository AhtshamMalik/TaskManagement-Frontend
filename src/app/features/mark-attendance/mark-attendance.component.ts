import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiButtonComponent } from '../../shared/components/ui-button/ui-button.component';
import { UiDateComponent } from '../../shared/components/ui-date/ui-date.component';
import { GridComponent, GridColumn } from '../../shared/components/ui-grid/grid.component';
import { PermissionService } from '../../core/auth/permission.service';
import { AttendanceApiService, AttendanceRequest, AttendanceRecord } from './attendance-api.service';

@Component({
  selector: 'app-mark-attendance',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    UiButtonComponent,
    UiDateComponent,
    GridComponent,
  ],
  templateUrl: './mark-attendance.component.html',
  styleUrls: ['./mark-attendance.component.scss']
})

export class MarkAttendanceComponent implements OnInit {
  selectedDate: Date = new Date();
  
  checkInTime: string = '';
  checkOutTime: string = '';
  isCheckInDisabled: boolean = false;
  isEditing: boolean = false;
  editingRecordId: number | null = null;
dateInputType: string = 'text';
displayDate: string = '';
  attendanceRecords: any[] = [];

  gridColumns: GridColumn[] = [
    { field: 'date', header: 'Date', type: 'text', width: '30%' },
    { field: 'checkIn', header: 'Check In Time', type: 'text', width: '25%' },
    { field: 'checkOut', header: 'Check Out Time', type: 'text', width: '25%' },
    { field: 'actions', header: 'Actions', type: 'action', actions: ['edit', 'delete'], width: '20%' },
  ];

  private userId: number = 0;

  constructor(
    private permissionService: PermissionService,
    private attendanceApiService: AttendanceApiService
  ) {}

  ngOnInit(): void {
    this.userId = this.permissionService.getUserId();
    this.setDefaultCheckInTime();
    this.loadAttendanceRecords();
  }

  private setDefaultCheckInTime(): void {
    const now = new Date();
    this.checkInTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  loadAttendanceRecords(): void {
    // Load attendance records for the current month
    const now = new Date();
    const fromDate = this.formatDateForApi(new Date(now.getFullYear(), now.getMonth(), 1));
    const toDate = this.formatDateForApi(new Date(now.getFullYear(), now.getMonth() + 1, 0));

    this.attendanceApiService.getAttendanceByDateRange(this.userId, fromDate, toDate).subscribe({
      next: (records: AttendanceRecord[]) => {
        this.attendanceRecords = records.map(record => ({
          ...record,
          date: this.formatDisplayDate(record.date),
          checkIn: this.formatDisplayTime(record.checkIn),
          checkOut: this.formatDisplayTime(record.checkOut),
          _rawDate: record.date,
          _rawCheckIn: record.checkIn,
          _rawCheckOut: record.checkOut,
        }));

        // Check if today's check-in already exists
        const todayStr = this.formatDisplayDate(new Date().toISOString());
        const todayRecord = this.attendanceRecords.find(r => r.date === todayStr);
        if (todayRecord) {
          this.isCheckInDisabled = true;
        }
      },
      error: (error) => {
        console.error('Error loading attendance records:', error);
      }
    });
  }

  saveAttendance(): void {
    if (!this.checkInTime) {
      alert('Please enter Check In Time.');
      return;
    }

    const attendanceData: AttendanceRequest = {
      userID: this.userId,
      date: this.formatDateForApi(this.selectedDate),
      checkIn: this.formatTimeForApi(this.checkInTime),
      checkOut: this.checkOutTime ? this.formatTimeForApi(this.checkOutTime) : '00:00:00',
      comments: '',
    };

    if (this.isEditing && this.editingRecordId) {
      // Update existing record
      this.attendanceApiService.updateAttendance(this.editingRecordId, attendanceData).subscribe({
        next: () => {
          alert('Attendance updated successfully!');
          this.cancelEdit();
          this.loadAttendanceRecords();
        },
        error: (error) => {
          console.error('Error updating attendance:', error);
          alert(`Error updating attendance: ${error.error?.message || error.message || 'Please try again.'}`);
        }
      });
    } else {
      // Save new record
      this.attendanceApiService.saveAttendance(attendanceData).subscribe({
        next: () => {
          alert('Attendance marked successfully!');
          this.resetForm();
          this.loadAttendanceRecords();
        },
        error: (error) => {
          console.error('Error saving attendance:', error);
          alert(`Error saving attendance: ${error.error?.message || error.message || 'Please try again.'}`);
        }
      });
    }
  }

  onEdit(record: any): void {
    this.isEditing = true;
    this.editingRecordId = record.id;
    this.selectedDate = new Date(record._rawDate);
    this.checkInTime = this.extractTimeForInput(record._rawCheckIn);
    this.checkOutTime = this.extractTimeForInput(record._rawCheckOut);
  }
  setTodayDate(): void {
  this.dateInputType = 'date';

  if (!this.selectedDate) {
    this.selectedDate = new Date();
  }

  // convert Date → yyyy-MM-dd (input ke liye)
  const d = this.selectedDate;
  this.displayDate = d.toISOString().split('T')[0];
}


  onDelete(record: any): void {
    if (!confirm('Are you sure you want to delete this attendance record?')) {
      return;
    }

    this.attendanceApiService.deleteAttendance(record.id).subscribe({
      next: () => {
        alert('Attendance record deleted successfully!');
        this.loadAttendanceRecords();
      },
      error: (error) => {
        console.error('Error deleting attendance:', error);
        alert(`Error deleting attendance: ${error.error?.message || error.message || 'Please try again.'}`);
      }
    });
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.editingRecordId = null;
    this.selectedDate = new Date();
    this.resetForm();
  }

  private resetForm(): void {
    this.checkInTime = '';
    this.checkOutTime = '';
    this.setDefaultCheckInTime();
  }

  // --- Formatting helpers ---

  private formatDateForApi(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00`;
  }

  private formatTimeForApi(time: string): string {
    if (!time) return '00:00:00';
    const parts = time.split(':');
    const hours = parts[0]?.padStart(2, '0') || '00';
    const minutes = parts[1]?.padStart(2, '0') || '00';
    const seconds = parts[2]?.padStart(2, '0') || '00';
    return `${hours}:${minutes}:${seconds}`;
  }

  private formatDisplayDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const month = monthNames[d.getMonth()];
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }

  private formatDisplayTime(timeStr: string): string {
    if (!timeStr || timeStr === '00:00:00') return '';
    const parts = timeStr.split(':');
    if (parts.length < 2) return timeStr;
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  }

  private extractTimeForInput(timeStr: string): string {
    if (!timeStr || timeStr === '00:00:00') return '';
    const parts = timeStr.split(':');
    if (parts.length < 2) return '';
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  }
 

}
