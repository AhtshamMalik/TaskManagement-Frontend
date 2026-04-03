import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface TimeLogEntry {
  id: number;
  userId: number;
  date: Date;
  details: TimeLogDetail[];
  createdOn?: Date;
  modifiedOn?: Date;
}

export interface TimeLogDetail {
  id?: number;
  taskId: number;
  taskTitle: string;
  startTime: string; // HH:MM format
  endTime: string;   // HH:MM format
  duration?: number; // in minutes
  notes?: string;
}

// API request interface for batch time log creation
export interface TimeLogBatchRequest {
  taskID: number;
  insertionDate: string;
  userID: number;
  startTime: string;
  endTime: string;
  modificationDate: string;
  modifiedBy: number;
  comments: string;
}

@Injectable({
  providedIn: 'root'
})
export class TimeLogService {
  private readonly baseUrl = environment.apiBaseUrl;
  
  constructor(private http: HttpClient) {}

  getTimeLogs(userId?: number): Observable<TimeLogEntry[]> {
    // In a real implementation, this would call the API
    // For now, return mock data
    const mockTimeLogs: TimeLogEntry[] = [
      {
        id: 1,
        userId: 1,
        date: new Date('2024-01-15'),
        details: [
          {
            id: 1,
            taskId: 1,
            taskTitle: 'Design Review',
            startTime: '09:00',
            endTime: '10:30',
            duration: 90,
            notes: 'Reviewed UI designs'
          }
        ]
      },
      {
        id: 2,
        userId: 1,
        date: new Date('2024-01-16'),
        details: [
          {
            id: 2,
            taskId: 2,
            taskTitle: 'Development',
            startTime: '10:00',
            endTime: '12:00',
            duration: 120,
            notes: 'Implemented new feature'
          }
        ]
      }
    ];
    
    return of(mockTimeLogs);
  }

  addTimeLog(timeLog: Omit<TimeLogEntry, 'id'>): Observable<TimeLogEntry> {
    // Convert time log entries to batch request format
    const batchRequests: TimeLogBatchRequest[] = this.convertToBatchRequests(timeLog);
    
    // Call the batch API endpoint
    return this.http.post<TimeLogEntry>(`${this.baseUrl}/TimeLog/batch`, batchRequests);
  }

  private convertToBatchRequests(timeLog: Omit<TimeLogEntry, 'id'>): TimeLogBatchRequest[] {
    const now = new Date();
    const dateString = now.toISOString();
    
    return timeLog.details.map(detail => ({
      taskID: detail.taskId,
      insertionDate: dateString,
      userID: timeLog.userId,
      startTime: this.convertToTimeFormat(detail.startTime),
      endTime: this.convertToTimeFormat(detail.endTime),
      modificationDate: dateString,
      modifiedBy: timeLog.userId,
      comments: detail.notes || `Time log entry for ${detail.taskTitle}`
    }));
  }

  private convertToTimeFormat(timeString: string): string {
    // Convert HH:MM format to HH:MM:SS format
    if (timeString.includes(':')) {
      const parts = timeString.split(':');
      if (parts.length === 2) {
        return `${parts[0]}:${parts[1]}:00`;
      }
    }
    return timeString;
  }

  updateTimeLog(timeLog: TimeLogEntry): Observable<TimeLogEntry> {
    // In a real implementation, this would update the record via API
    const updatedTimeLog: TimeLogEntry = {
      ...timeLog,
      modifiedOn: new Date()
    };
    
    return of(updatedTimeLog);
  }

  deleteTimeLog(id: number): Observable<boolean> {
    // In a real implementation, this would delete via API
    return of(true);
  }

  calculateDuration(startTime: string, endTime: string): number {
    // Calculate duration in minutes between two time strings (HH:MM format)
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    
    const startTotalMinutes = startHour * 60 + startMinute;
    const endTotalMinutes = endHour * 60 + endMinute;
    
    // Handle overnight times (end time is earlier than start)
    if (endTotalMinutes < startTotalMinutes) {
      return 24 * 60 - startTotalMinutes + endTotalMinutes;
    }
    
    return endTotalMinutes - startTotalMinutes;
  }

  getUserSummary(): Observable<any[]> {
    // Call the API to get user summary data
    return this.http.get<any[]>(`${this.baseUrl}/timelog/user/summary`);
  }

  getTimeLogByDate(date: string): Observable<TimeLogEntry> {
    // Call the API to get time log details for a specific date
    return this.http.get<TimeLogEntry>(`${this.baseUrl}/timelog/date/${date}`);
  }
}