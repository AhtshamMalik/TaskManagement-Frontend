import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';

export interface AttendanceRequest {
  userID: number;
  date: string;
  checkIn: string;
  checkOut: string;
  comments?: string;
}

export interface AttendanceResponse {
  id?: number;
  userID: number;
  date: string;
  checkIn: string;
  checkOut: string;
  status?: string;
}

export interface AttendanceRecord {
  id: number;
  userID: number;
  date: string;
  checkIn: string;
  checkOut: string;
  comments?: string;
  status?: string;
}

export interface AttendanceQueryParams {
  userID: number;
  fromDate: string;
  toDate: string;
}

@Injectable({ providedIn: 'root' })
export class AttendanceApiService {
  constructor(private readonly api: ApiService) {}

  saveAttendance(attendance: AttendanceRequest): Observable<AttendanceResponse> {
    return this.api.post<AttendanceResponse, AttendanceRequest>('/userattendance', attendance);
  }

  getAttendanceByDateRange(userID: number, fromDate: string, toDate: string): Observable<AttendanceRecord[]> {
    return this.api.get<AttendanceRecord[]>(`/userattendance/user/${userID}/from/${fromDate}/to/${toDate}`);
  }

  getAttendance(userID: number, date: string): Observable<AttendanceRecord> {
    return this.api.get<AttendanceRecord>(`/userattendance/user/${userID}/date/${date}`);
  }

  updateAttendance(id: number, attendance: AttendanceRequest): Observable<AttendanceResponse> {
    return this.api.put<AttendanceResponse, AttendanceRequest>(`/userattendance/${id}`, attendance);
  }

  deleteAttendance(id: number): Observable<any> {
    return this.api.delete(`/userattendance/${id}`);
  }
}