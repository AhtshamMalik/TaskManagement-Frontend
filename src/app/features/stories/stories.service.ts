import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, tap, throwError } from 'rxjs';
import { StoriesApiService } from './stories-api.service';
import type { Story, CreateStoryRequest, UpdateStoryRequest } from './stories-api.service';
export type { Story, CreateStoryRequest, UpdateStoryRequest } from './stories-api.service';
import { LoggerService } from '../../core/logger.service';

@Injectable({ providedIn: 'root' })
export class StoriesService {
  private readonly _stories$ = new BehaviorSubject<Story[]>([]);
  private readonly _loading$ = new BehaviorSubject<boolean>(false);
  private readonly _error$ = new BehaviorSubject<string | null>(null);

  constructor(
    private readonly storiesApi: StoriesApiService,
    private readonly logger: LoggerService
  ) {}

  get stories$(): Observable<Story[]> {
    return this._stories$.asObservable();
  }

  get loading$(): Observable<boolean> {
    return this._loading$.asObservable();
  }

  get error$(): Observable<string | null> {
    return this._error$.asObservable();
  }

  loadStories(): void {
    this._loading$.next(true);
    this._error$.next(null);

    this.storiesApi.getStories().pipe(
      tap(stories => {
        this.logger.log('Stories loaded from API', stories);
        this._stories$.next(stories);
      }),
      catchError(error => {
        this.logger.error('Error loading stories', error);
        this._error$.next('Failed to load stories');
        return throwError(() => error);
      })
    ).subscribe({
      next: () => this._loading$.next(false),
      error: () => this._loading$.next(false)
    });
  }

  createStory(payload: CreateStoryRequest) {
    return this.storiesApi.createStory(payload).pipe(
      tap(newStory => {
        this.logger.log('Story created', newStory);
        const current = this._stories$.value;
        this._stories$.next([...current, newStory]);
      }),
      catchError(error => {
        this.logger.error('Error creating story', error);
        this._error$.next('Failed to create story');
        return throwError(() => error);
      })
    );
  }

  updateStory(storyId: number, payload: UpdateStoryRequest) {
    return this.storiesApi.updateStory(storyId, payload).pipe(
      tap(updatedStory => {
        this.logger.log('Story updated', updatedStory);
        const current = this._stories$.value;
        this._stories$.next(current.map(s => s.storyId === storyId ? updatedStory : s));
      }),
      catchError(error => {
        this.logger.error('Error updating story', error);
        this._error$.next('Failed to update story');
        return throwError(() => error);
      })
    );
  }

  deleteStory(storyId: number) {
    return this.storiesApi.deleteStory(storyId).pipe(
      tap(() => {
        this.logger.log('Story deleted', storyId);
        const current = this._stories$.value;
        this._stories$.next(current.filter(s => s.storyId !== storyId));
      }),
      catchError(error => {
        this.logger.error('Error deleting story', error);
        this._error$.next('Failed to delete story');
        return throwError(() => error);
      })
    );
  }
}