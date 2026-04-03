import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';

// Define your DTOs/interfaces here or in separate files
export interface Project {
  projectId: number;
  name: string;
  description?: string;
  createdAt: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
}

@Injectable({ providedIn: 'root' })
export class ProjectsApiService {
  constructor(private readonly api: ApiService) {}

  // GET /api/projects
  getProjects(): Observable<Project[]> {
    return this.api.get<Project[]>('/projects');
  }

  // GET /api/projects/{id}
  getProject(id: number): Observable<Project> {
    if (!id || id === undefined) {
      throw new Error(`Invalid project ID: ${id}`);
    }
    return this.api.get<Project>(`/projects/${id}`);
  }

  // POST /api/projects
  createProject(project: CreateProjectRequest): Observable<Project> {
    return this.api.post<Project, CreateProjectRequest>('/projects', project);
  }

  // PUT /api/projects/{id}
  updateProject(id: number, project: Partial<CreateProjectRequest>): Observable<Project> {
    if (!id || id === undefined) {
      throw new Error(`Invalid project ID: ${id}`);
    }
    return this.api.put<Project, Partial<CreateProjectRequest>>(`/projects/${id}`, project);
  }

  // DELETE /api/projects/{id}
  deleteProject(id: number): Observable<void> {
    if (!id || id === undefined) {
      throw new Error(`Invalid project ID: ${id}`);
    }
    return this.api.delete<void>(`/projects/${id}`);
  }
}