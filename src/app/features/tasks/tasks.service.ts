import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { TasksApiService, TaskItem, CreateTaskRequest, TaskStatus, TaskPriority } from './tasks-api.service';
export type { TaskItem, CreateTaskRequest, TaskStatus, TaskPriority } from './tasks-api.service';
import { LoggerService } from '../../core/logger.service';

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly _tasks$ = new BehaviorSubject<TaskItem[]>([]);
  private readonly _taskStatuses$ = new BehaviorSubject<TaskStatus[]>([]);
  private readonly _taskPriorities$ = new BehaviorSubject<TaskPriority[]>([]);
  private readonly _loading$ = new BehaviorSubject<boolean>(false);
  private readonly _error$ = new BehaviorSubject<string | null>(null);

  constructor(
    private readonly tasksApi: TasksApiService,
    private readonly logger: LoggerService
  ) {}

  get tasks$(): Observable<TaskItem[]> {
    return this._tasks$.asObservable();
  }

  get taskStatuses$(): Observable<TaskStatus[]> {
    return this._taskStatuses$.asObservable();
  }

  get taskPriorities$(): Observable<TaskPriority[]> {
    return this._taskPriorities$.asObservable();
  }

  get loading$(): Observable<boolean> {
    return this._loading$.asObservable();
  }

  get error$(): Observable<string | null> {
    return this._error$.asObservable();
  }

  loadTaskStatuses(): void {
    this.tasksApi.getTaskStatuses().subscribe({
      next: (statuses) => {
        this.logger.log('Task statuses loaded', statuses);
        this._taskStatuses$.next(statuses);
      },
      error: (err) => {
        this.logger.error('Failed to load task statuses', err);
      }
    });
  }

  loadTaskPriorities(): void {
    this.tasksApi.getTaskPriorities().subscribe({
      next: (priorities) => {
        this.logger.log('Task priorities loaded', priorities);
        this._taskPriorities$.next(priorities);
      },
      error: (err) => {
        this.logger.error('Failed to load task priorities', err);
      }
    });
  }

  loadTasks(): void {
    this._loading$.next(true);
    this._error$.next(null);

    this.tasksApi.getAllTasks().pipe(
      tap(tasks => {
        this.logger.log('Tasks loaded from API', tasks);
        this._tasks$.next(tasks);
      }),
      catchError(error => {
        this.logger.error('GetAllTasks failed, falling back to /tasks', error);
        return this.tasksApi.getTasks().pipe(
          tap(tasks => {
            this.logger.log('Tasks loaded from fallback /tasks', tasks);
            this._tasks$.next(tasks);
          }),
          catchError(err2 => {
            this.logger.error('Error loading tasks (fallback)', err2);
            this._error$.next('Failed to load tasks');
            return throwError(() => err2);
          })
        );
      })
    ).subscribe({
      next: () => this._loading$.next(false),
      error: () => this._loading$.next(false)
    });
  }

  createTask(payload: CreateTaskRequest): Observable<TaskItem> {
    return this.tasksApi.createTask(payload).pipe(
      tap(newTask => {
        this.logger.log('Task created', newTask);
        const current = this._tasks$.value;
        this._tasks$.next([...current, newTask]);
      }),
      catchError(error => {
        this.logger.error('Error creating task', error);
        this._error$.next('Failed to create task');
        return throwError(() => error);
      })
    );
  }

  deleteTask(taskItemId: number): Observable<void> {
    this._loading$.next(true);
    this._error$.next(null);
    return this.tasksApi.deleteTask(taskItemId).pipe(
      tap(() => {
        const current = this._tasks$.value;
        this._tasks$.next(current.filter(t => t.taskItemId !== taskItemId));
      }),
      catchError(error => {
        this.logger.error('Error deleting task', error);
        this._error$.next('Failed to delete task');
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    );
  }

  updateTask(taskItemId: number, payload: Partial<CreateTaskRequest>): Observable<TaskItem> {
    this._loading$.next(true);
    this._error$.next(null);
    return this.tasksApi.updateTask(taskItemId, payload).pipe(
      tap(updated => {
        const current = this._tasks$.value;
        const idx = current.findIndex(t => t.taskItemId === taskItemId);
        if (idx !== -1) {
          current[idx] = updated;
          this._tasks$.next([...current]);
        }
      }),
      catchError(error => {
        this.logger.error('Error updating task', error);
        this._error$.next('Failed to update task');
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    );
  }

  updateTaskStatus(taskItemId: number, statusId: number): Observable<TaskItem> {
    this._loading$.next(true);
    this._error$.next(null);
    return this.tasksApi.updateTaskStatus(taskItemId, statusId).pipe(
      tap(updated => {
        const current = this._tasks$.value;
        const idx = current.findIndex(t => t.taskItemId === taskItemId);
        if (idx !== -1) {
          current[idx] = updated;
          this._tasks$.next([...current]);
        }
      }),
      catchError(error => {
        this.logger.error('Error updating task status', error);
        this._error$.next('Failed to update task status');
        return throwError(() => error);
      }),
      tap(() => this._loading$.next(false))
    );
  }
}