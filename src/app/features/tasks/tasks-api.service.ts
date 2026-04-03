import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/api.service';

export interface TaskItem {
  taskItemId: number;
  title: string;
  description: string;
  storyId: number;
  storyTitle: string;
  phaseName: string;
  projectName: string;
  statusId: number;
  statusName: string;
  priorityId: number;
  priorityName: string;
  assignedToUserId: number;
  assignedToUserName: string;
  dueDate: string;
  createdByUserId: number;
  createdByUserName: string;
  createdOn: string;
  modifiedOn: string | null;
  isDeleted: boolean;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  storyId: number;
  statusId: number;
  priorityId: number;
  assignedToUserId: number;
  dueDate: string;
}

export interface TaskStatus {
  statusId: number;
  name: string;
}

export interface TaskPriority {
  priorityId: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class TasksApiService {
  constructor(private readonly api: ApiService) {}

  getTaskStatuses(): Observable<TaskStatus[]> {
    return this.api.get<TaskStatus[]>('/Status');
  }

  getTaskPriorities(): Observable<TaskPriority[]> {
    return this.api.get<TaskPriority[]>('/Priority');
  }

  getTasks(): Observable<TaskItem[]> {
    return this.api.get<TaskItem[]>('/tasks');
  }

  getAllTasks(): Observable<TaskItem[]> {
    return this.api.get<TaskItem[]>('/tasks/getAllTasks');
  }

  getTasksByProject(projectId: number): Observable<TaskItem[]> {
    return this.api.get<TaskItem[]>(`/tasks/project/${projectId}`);
  }

  createTask(payload: CreateTaskRequest): Observable<TaskItem> {
    return this.api.post<TaskItem, CreateTaskRequest>('/tasks', payload);
  }

  deleteTask(taskItemId: number): Observable<void> {
    return this.api.delete<void>(`/tasks/${taskItemId}`);
  }

  updateTask(taskItemId: number, payload: Partial<CreateTaskRequest>): Observable<TaskItem> {
    return this.api.put<TaskItem, Partial<CreateTaskRequest>>(`/tasks/${taskItemId}`, payload);
  }

  updateTaskStatus(taskItemId: number, statusId: number): Observable<TaskItem> {
    return this.api.put<TaskItem, { statusId: number }>(`/tasks/${taskItemId}/status`, { statusId });
  }
}


