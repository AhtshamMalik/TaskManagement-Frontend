import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { PhasesApiService } from './phases-api.service';
import type { Phase, CreatePhaseRequest } from './phases-api.service';
export type { Phase, CreatePhaseRequest } from './phases-api.service';
import { LoggerService } from '../../core/logger.service';

@Injectable({ providedIn: 'root' })
export class PhasesService {
  private readonly _phases$ = new BehaviorSubject<Phase[]>([]);
  private readonly _loading$ = new BehaviorSubject<boolean>(false);
  private readonly _error$ = new BehaviorSubject<string | null>(null);

  constructor(
    private readonly phasesApi: PhasesApiService,
    private readonly logger: LoggerService
  ) {}

  get phases$(): Observable<Phase[]> {
    return this._phases$.asObservable();
  }

  get loading$(): Observable<boolean> {
    return this._loading$.asObservable();
  }

  get error$(): Observable<string | null> {
    return this._error$.asObservable();
  }

  loadPhases(): void {
    this._loading$.next(true);
    this._error$.next(null);

    this.phasesApi.getPhases().pipe(
      tap(phases => {
        this.logger.log('Phases loaded from API', phases);
        this._phases$.next(phases);
      }),
      catchError(error => {
        this.logger.error('Error loading phases', error);
        this._error$.next('Failed to load phases');
        return throwError(() => error);
      })
    ).subscribe({
      next: () => this._loading$.next(false),
      error: () => this._loading$.next(false)
    });
  }

  loadPhasesByProject(projectId: number): void {
    this._loading$.next(true);
    this._error$.next(null);

    this.phasesApi.getPhasesByProject(projectId).pipe(
      tap(phases => {
        this.logger.log(`Phases loaded for project ${projectId}`, phases);
        this._phases$.next(phases);
      }),
      catchError(error => {
        this.logger.error(`Error loading phases for project ${projectId}`, error);
        this._error$.next('Failed to load phases for project');
        return throwError(() => error);
      })
    ).subscribe({
      next: () => this._loading$.next(false),
      error: () => this._loading$.next(false)
    });
  }

  createPhase(phase: CreatePhaseRequest): Observable<Phase> {
    return this.phasesApi.createPhase(phase).pipe(
      tap(newPhase => {
        this.logger.log('Phase created', newPhase);
        const currentPhases = this._phases$.value;
        this._phases$.next([...currentPhases, newPhase]);
      }),
      catchError(error => {
        this.logger.error('Error creating phase', error);
        this._error$.next('Failed to create phase');
        return throwError(() => error);
      })
    );
  }

  updatePhase(phaseId: number, phase: Partial<CreatePhaseRequest>): Observable<Phase> {
    return this.phasesApi.updatePhase(phaseId, phase).pipe(
      tap(updatedPhase => {
        this.logger.log('Phase updated', updatedPhase);
        const currentPhases = this._phases$.value;
        const index = currentPhases.findIndex(p => p.phaseId === phaseId);
        if (index !== -1) {
          currentPhases[index] = updatedPhase;
          this._phases$.next([...currentPhases]);
        }
      }),
      catchError(error => {
        this.logger.error('Error updating phase', error);
        this._error$.next('Failed to update phase');
        return throwError(() => error);
      })
    );
  }

  deletePhase(phaseId: number): Observable<void> {
    return this.phasesApi.deletePhase(phaseId).pipe(
      tap(() => {
        this.logger.log('Phase deleted', phaseId);
        const currentPhases = this._phases$.value;
        this._phases$.next(currentPhases.filter(p => p.phaseId !== phaseId));
      }),
      catchError(error => {
        this.logger.error('Error deleting phase', error);
        this._error$.next('Failed to delete phase');
        return throwError(() => error);
      })
    );
  }
}