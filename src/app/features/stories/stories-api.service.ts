import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';

export interface Story {
  storyId: number;
  title: string;
  description: string;
  phaseId: number;
  phaseName: string;
  projectName: string;
  createdOn: string;
  isDeleted: boolean;
}

export interface CreateStoryRequest {
  phaseId: number;
  title: string;
  description?: string;
}

export interface UpdateStoryRequest {
  phaseId: number;
  title: string;
  description?: string;
}

@Injectable({ providedIn: 'root' })
export class StoriesApiService {
  constructor(private readonly api: ApiService) {}

  getStories(): Observable<Story[]> {
    return this.api.get<Story[]>('/stories');
  }

  getStoriesByPhase(phaseId: number): Observable<Story[]> {
    return this.api.get<Story[]>(`/stories/phase/${phaseId}`);
  }
  
  createStory(payload: CreateStoryRequest): Observable<Story> {
    return this.api.post<Story, CreateStoryRequest>('/stories', payload);
  }
  
  updateStory(storyId: number, payload: UpdateStoryRequest): Observable<Story> {
    return this.api.put<Story, UpdateStoryRequest>(`/stories/${storyId}`, payload);
  }
  
  deleteStory(storyId: number): Observable<void> {
    return this.api.delete<void>(`/stories/${storyId}`);
  }
}
