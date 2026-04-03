import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { ProjectsApiService } from './projects-api.service';
import type { Project, CreateProjectRequest } from './projects-api.service';
export type { Project, CreateProjectRequest } from './projects-api.service';
import { LoggerService } from '../../core/logger.service';

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly _projects$ = new BehaviorSubject<Project[]>([]);
  private readonly _loading$ = new BehaviorSubject<boolean>(false);
  private readonly _error$ = new BehaviorSubject<string | null>(null);

  constructor(
    private readonly projectsApi: ProjectsApiService,
    private readonly logger: LoggerService
  ) {
    this.loadProjects(); // Load projects on service initialization
  }

  get projects$(): Observable<Project[]> {
    return this._projects$.asObservable();
  }

  get loading$(): Observable<boolean> {
    return this._loading$.asObservable();
  }

  get error$(): Observable<string | null> {
    return this._error$.asObservable();
  }

  loadProjects(): void {
    this._loading$.next(true);
    this._error$.next(null);

    this.projectsApi.getProjects().pipe(
      tap(projects => {
        this.logger.log('Projects loaded from API', projects);
        // Validate that projects have valid IDs
        const invalidProjects = projects.filter(p => !p.projectId || p.projectId === undefined || p.projectId <= 0);
        if (invalidProjects.length > 0) {
          this.logger.error('Projects with invalid IDs found', invalidProjects);
          // Filter out invalid projects
          const validProjects = projects.filter(p => p.projectId && p.projectId > 0);
          this.logger.log(`Filtered out ${invalidProjects.length} invalid projects, keeping ${validProjects.length} valid ones`);
          this._projects$.next(validProjects);
          return;
        }
        this._projects$.next(projects);
      }),
      catchError(error => {
        const errorMessage = 'Failed to load projects';
        this.logger.error(errorMessage, error);
        this._error$.next(errorMessage);
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    ).subscribe();
  }

  createProject(projectData: CreateProjectRequest): Observable<Project> {
    this._loading$.next(true);
    this._error$.next(null);

    return this.projectsApi.createProject(projectData).pipe(
      tap(newProject => {
        this.logger.log('Project created with response', newProject);

        // Validate the created project has a valid ID
        if (!newProject.projectId || newProject.projectId <= 0) {
          this.logger.error('Created project has invalid ID', newProject);
          this._error$.next('Project was created but returned invalid ID. Please refresh the page.');
          return;
        }

        const currentProjects = this._projects$.value;
        this._projects$.next([...currentProjects, newProject]);
      }),
      catchError(error => {
        const errorMessage = 'Failed to create project';
        this.logger.error(errorMessage, error);
        this._error$.next(errorMessage);
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    );
  }

  updateProject(id: number, projectData: Partial<CreateProjectRequest>): Observable<Project> {
    this._loading$.next(true);
    this._error$.next(null);

    return this.projectsApi.updateProject(id, projectData).pipe(
      tap(updatedProject => {
        this.logger.log('Project updated with response', updatedProject);

        // Validate the updated project has a valid ID
        if (!updatedProject.projectId || updatedProject.projectId <= 0) {
          this.logger.error('Updated project has invalid ID', updatedProject);
          this._error$.next('Project was updated but returned invalid ID. Please refresh the page.');
          return;
        }

        const currentProjects = this._projects$.value;
        const updatedProjects = currentProjects.map(p =>
          p.projectId === id ? updatedProject : p
        );
        this._projects$.next(updatedProjects);
      }),
      catchError(error => {
        const errorMessage = 'Failed to update project';
        this.logger.error(errorMessage, error);
        this._error$.next(errorMessage);
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    );
  }

  deleteProject(id: number): Observable<void> {
    this._loading$.next(true);
    this._error$.next(null);

    return this.projectsApi.deleteProject(id).pipe(
      tap(() => {
        this.logger.log('Project deleted', { id });
        const currentProjects = this._projects$.value;
        const filteredProjects = currentProjects.filter(p => p.projectId !== id);
        this._projects$.next(filteredProjects);
      }),
      catchError(error => {
        const errorMessage = 'Failed to delete project';
        this.logger.error(errorMessage, error);
        this._error$.next(errorMessage);
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    );
  }

  // Keep for backward compatibility during transition
  // Removed demo helpers: service now relies on API for all operations
}
