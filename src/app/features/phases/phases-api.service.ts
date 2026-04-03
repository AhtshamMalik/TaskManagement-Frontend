import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';

export interface Phase {
  phaseId: number;
  name: string;
  projectId: number;
  projectName: string;
  sortOrder: number;
  startDate: string | null;
  endDate: string | null;
  createdOn: string;
  isDeleted: boolean;
}

export interface CreatePhaseRequest {
  projectId: number;
  name: string;
  startDate: string | null;
  endDate: string | null;
  sortOrder?: number;
}

@Injectable({ providedIn: 'root' })
export class PhasesApiService {
  constructor(private readonly api: ApiService) {}

  getPhases(): Observable<Phase[]> {
    return this.api.get<Phase[]>('/phases');
  }

  getPhasesByProject(projectId: number): Observable<Phase[]> {
    return this.api.get<Phase[]>(`/phases/project/${projectId}`);
  }

  createPhase(phase: CreatePhaseRequest): Observable<Phase> {
    return this.api.post<Phase>('/phases', phase);
  }

  updatePhase(phaseId: number, phase: Partial<CreatePhaseRequest>): Observable<Phase> {
    return this.api.put<Phase>(`/phases/${phaseId}`, phase);
  }

  deletePhase(phaseId: number): Observable<void> {
    return this.api.delete<void>(`/phases/${phaseId}`);
  }
}