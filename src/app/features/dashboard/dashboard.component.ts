import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { GridComponent, GridColumn } from '../../shared/components/ui-grid/grid.component';
import { TasksService, TaskItem } from '../tasks/tasks.service';
import { AuthService } from '../../core/auth/auth.service';
import { ModalComponent } from '../../shared/components/ui-modal/modal.component';
import { DropdownComponent, DropdownItem } from '../../shared/components/ui-dropdown/dropdown.component';

@Component({
  selector: 'ta-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, GridComponent, ModalComponent, DropdownComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit {
  private readonly tasksService = inject(TasksService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  myTasks$: Observable<TaskItem[]> = combineLatest([
    this.tasksService.tasks$,
    this.authService.currentUser$
  ]).pipe(
    map(([tasks, user]) => {
      if (!user) return [];
      return tasks.filter(t => t.assignedToUserId === user.userId);
    })
  );

  completedTasksCount$: Observable<number> = this.myTasks$.pipe(
    map(tasks => tasks.filter(t => t.statusName?.toLowerCase().includes('done') || t.statusName?.toLowerCase().includes('complete')).length)
  );

  inProgressTasksCount$: Observable<number> = this.myTasks$.pipe(
    map(tasks => tasks.filter(t => t.statusName?.toLowerCase().includes('in progress') || t.statusName?.toLowerCase().includes('active')).length)
  );

  overdueTasksCount$: Observable<number> = this.myTasks$.pipe(
    map(tasks => tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date()).length)
  );

  columns: GridColumn[] = [
    { field: 'taskItemId', header: 'ID', width: '60px', sortable: true, visible: false },
    { field: 'title', header: 'Title', sortable: true },
    { field: 'description', header: 'Description', visible: false },
    { field: 'statusName', header: 'Status', width: '100px', sortable: true },
    { field: 'priorityName', header: 'Priority', width: '100px', sortable: true },
    { field: 'dueDate', header: 'Due Date', width: '150px', sortable: true },
    { field: 'actions', header: 'Details', width: '80px', type: 'action', actions: ['detail'] }
  ];

  showDetailModal = false;
  selectedTask: TaskItem | null = null;
  detailForm = this.fb.group({
    title: [''],
    description: [''],
    statusId: [null as number | null],
    priorityId: [null as number | null],
    dueDate: [''],
  });

  statusItems$: Observable<DropdownItem[]> = this.tasksService.taskStatuses$.pipe(
    map(statuses => statuses.map(s => ({ label: s.name, value: s.statusId })))
  );
  priorityItems$: Observable<DropdownItem[]> = this.tasksService.taskPriorities$.pipe(
    map(priorities => priorities.map(p => ({ label: p.name, value: p.priorityId })))
  );

  ngOnInit(): void {
    this.tasksService.loadTasks();
    this.tasksService.loadTaskStatuses();
    this.tasksService.loadTaskPriorities();
  }

  onDetail(task: TaskItem): void {
    this.selectedTask = task;
    this.detailForm.patchValue({
      title: task.title,
      description: task.description,
      statusId: task.statusId,
      priorityId: task.priorityId,
      dueDate: task.dueDate,
    });
    this.detailForm.get('title')?.disable();
    this.detailForm.get('description')?.disable();
    this.detailForm.get('priorityId')?.disable();
    this.detailForm.get('dueDate')?.disable();
    this.detailForm.get('statusId')?.enable();
    this.showDetailModal = true;
  }

  closeDetail(): void {
    this.showDetailModal = false;
    this.selectedTask = null;
  }

  onStatusSelect(statusId: number): void {
    if (!this.selectedTask) return;
    
    // Update the status in the form
    this.detailForm.patchValue({ statusId });
    
    const id = this.selectedTask.taskItemId;
    
    // Update only the status using a specific endpoint that doesn't require all fields
    this.tasksService.updateTaskStatus(id, statusId).subscribe({
      next: (updatedTask: TaskItem) => {
        // Update the selected task with the new status
        if (this.selectedTask) {
          this.selectedTask.statusId = updatedTask.statusId;
          this.selectedTask.statusName = updatedTask.statusName;
        }
      },
      error: (error: any) => {
        console.error('Error updating task status:', error);
        // Optionally revert the form value if update failed
        if (this.selectedTask) {
          this.detailForm.patchValue({ statusId: this.selectedTask.statusId });
        }
      }
    });
  }

  refreshTasks(): void {
    this.tasksService.loadTasks();
  }

  onPageChange(event: { pageIndex: number; pageSize: number }): void {
    // Handle page change if needed
    console.log('Page changed:', event);
  }
}