import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GridComponent } from '../../../shared/components/ui-grid/grid.component';
import { UiDateComponent } from '../../../shared/components/ui-date/ui-date.component';
import { UiButtonComponent } from '../../../shared/components/ui-button/ui-button.component';
import { DropdownComponent } from '../../../shared/components/ui-dropdown/dropdown.component';
import { AttendanceApiService, AttendanceRecord } from '../../mark-attendance/attendance-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { UsersApiService, SystemUser } from '../../users/users-api.service';

interface AttendanceReportRow {
  name: string;
  date: string;
  checkIn: string;
  checkOut: string;
  totalHours: string;
  comments: string;
}

@Component({
  selector: 'app-attendance-report',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    GridComponent,
    UiDateComponent,
    UiButtonComponent,
    DropdownComponent
  ],
  templateUrl: './attendance-report.component.html',
  styleUrls: ['./attendance-report.component.scss']
})
export class AttendanceReportComponent implements OnInit {
  fromDate: Date = new Date(new Date().setDate(new Date().getDate() - 30));
  toDate: Date = new Date();
  
  reportData: AttendanceReportRow[] = [];
  isLoading = false;
  
  usersList: { label: string; value: number }[] = [];
  selectedUserId: number | null = null;
  
  gridColumns = [
    { field: 'name', header: 'Name', sortable: true },
    { field: 'date', header: 'Date', sortable: true },
    { field: 'checkIn', header: 'Check In', sortable: true },
    { field: 'checkOut', header: 'Check Out', sortable: true },
    { field: 'totalHours', header: 'Total Hours', sortable: true },
    { field: 'comments', header: 'Comments', sortable: true }
  ];

  constructor(
    private attendanceApiService: AttendanceApiService,
    private usersApiService: UsersApiService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
    this.selectedUserId = this.authService.currentUser?.userId || null;
    this.loadReportData();
  }

  loadUsers(): void {
    this.usersApiService.getUsers().subscribe({
      next: (users: SystemUser[]) => {
        this.usersList = users.map(user => ({
          label: user.name || user.email.split('@')[0], // Use name if available, otherwise email prefix
          value: user.userId
        }));
      },
      error: (error) => {
        console.error('Error loading users:', error);
        // If there's an error, at least add the current user
        const currentUser = this.authService.currentUser;
        if (currentUser) {
          this.usersList = [{
            label: currentUser.email.split('@')[0],
            value: currentUser.userId
          }];
        }
      }
    });
  }

  loadReportData(): void {
    this.isLoading = true;
    const userID = this.selectedUserId || this.authService.currentUser?.userId || 1;
    
    const fromDateStr = this.formatDate(this.fromDate);
    const toDateStr = this.formatDate(this.toDate);

    this.attendanceApiService.getAttendanceByDateRange(userID, fromDateStr, toDateStr).subscribe({
      next: (records: AttendanceRecord[]) => {
        // Get the user's name based on selected user ID
        const selectedUser = this.usersList.find(u => u.value === userID);
        const userName = selectedUser ? selectedUser.label : 'User';
        
        this.reportData = records.map(record => ({
          name: userName,
          date: this.formatDisplayDate(record.date),
          checkIn: record.checkIn,
          checkOut: record.checkOut || '-',
          totalHours: record.checkOut ? this.calculateTotalHours(record.checkIn, record.checkOut) : 'N/A',
          comments: record.comments || '-'
        }));
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading attendance report:', error);
        this.isLoading = false;
        // Handle error appropriately
      }
    });
  }

  onDateChange(): void {
    this.loadReportData();
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00`;
  }

  private formatDisplayDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  exportToExcel(): void {
    if (!this.reportData || this.reportData.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV content
    let csvContent = 'Name,Date,Check In,Check Out,Total Hours,Comments\n';
    
    this.reportData.forEach(row => {
      const rowArray = [
        this.escapeCsvField(row.name),
        this.escapeCsvField(row.date),
        this.escapeCsvField(row.checkIn),
        this.escapeCsvField(row.checkOut),
        this.escapeCsvField(row.totalHours),
        this.escapeCsvField(row.comments)
      ];
      
      csvContent += rowArray.join(',') + '\n';
    });
    
    // Create and download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `Attendance_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  
  private escapeCsvField(field: string): string {
    if (field === null || field === undefined) {
      return '';
    }
    
    const str = String(field);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }
  
  private calculateTotalHours(checkIn: string, checkOut: string): string {
    if (!checkIn || !checkOut) {
      return '0h 0m';
    }
    
    // Parse time strings (HH:mm:ss format)
    const [inHours, inMinutes, inSeconds] = checkIn.split(':').map(Number);
    const [outHours, outMinutes, outSeconds] = checkOut.split(':').map(Number);
    
    // Create Date objects for today with the given times
    const today = new Date();
    const checkInTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), inHours, inMinutes, inSeconds);
    const checkOutTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), outHours, outMinutes, outSeconds);
    
    // Calculate difference in milliseconds
    let diffMs = checkOutTime.getTime() - checkInTime.getTime();
    
    // Handle overnight shifts (if check-out is before check-in)
    if (diffMs < 0) {
      diffMs += 24 * 60 * 60 * 1000; // Add 24 hours in milliseconds
    }
    
    // Convert to hours and minutes
    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    return `${hours}h ${minutes}m`;
  }
}