import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DropdownComponent, DropdownItem } from '../../../shared/components/ui-dropdown/dropdown.component';
import { UiInputComponent } from '../../../shared/components/ui-input/ui-input.component';
import { UiDateComponent } from '../../../shared/components/ui-date/ui-date.component';
import { UiButtonComponent } from '../../../shared/components/ui-button/ui-button.component';
import { ModalComponent } from '../../../shared/components/ui-modal/modal.component';
import { GridComponent, GridColumn } from '../../../shared/components/ui-grid/grid.component';
import { ProjectsService, Project } from '../../projects/projects.service';
import { PhasesService, Phase } from '../../phases/phases.service';
import { StoriesApiService, Story } from '../../stories/stories-api.service';
import { UsersApiService, SystemUser } from '../../users/users-api.service';
import { TasksService, TaskItem, TaskStatus } from '../tasks.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { LoggerService } from '../../../core/logger.service';
import * as XLSX from 'xlsx';

@Component({
  selector: 'ta-task-assignment',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownComponent, UiInputComponent, UiDateComponent, UiButtonComponent, ModalComponent, GridComponent],
  styles: [`
    .task-form {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .form-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
    }
    .form-row.two-cols {
      grid-template-columns: repeat(2, 1fr);
    }
    .form-row.full-width {
      grid-template-columns: 1fr;
    }
    /* Make description taller if needed, though ui-input might control height */
    .task-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .actions {
      display: flex;
      gap: 0.5rem;
    }
  `],
  template: `
    <section class="task-assignment">
      <div class="task-header">
        <h2>Tasks</h2>
        <div class="actions">
          <ta-button label="Export as Excel" (click)="exportToExcel()" variant="secondary"></ta-button>
          <ta-button label="Add New Task" (click)="openCreateModal()" [disabled]="(loading$ | async) ?? false"></ta-button>
        </div>
      </div>

      <div class="tasks-grid" *ngIf="!(loading$ | async)">
        <ta-grid
          [columns]="columns"
          [items]="tasks$ | async"
          (edit)="onEdit($event)"
          (delete)="onDelete($event)"
          (pageChange)="onPageChange($event)">
        </ta-grid>
      </div>

      <ta-modal
        [open]="showCreateModal"
        (openChange)="showCreateModal = $event"
        title="Create New Task"
        (confirm)="onSubmit()"
        [closeOnConfirm]="false"
        width="800px">
      <form [formGroup]="taskForm" class="task-form">
        <!-- Row 1: Project, Phase, Story -->
        <div class="form-row">
          <div class="form-group">
            <ta-dropdown
              label="Project"
              [items]="(projectItems$ | async) || []"
              [selectedValue]="taskForm.get('projectId')?.value"
              (select)="onProjectSelect($event)"
              placeholder="Select a project">
            </ta-dropdown>
          </div>
          <div class="form-group">
            <ta-dropdown
              label="Phase"
              [items]="(phaseItems$ | async) || []"
              [selectedValue]="taskForm.get('phaseId')?.value"
              (select)="onPhaseSelect($event)"
              placeholder="Select a phase">
            </ta-dropdown>
          </div>
          <div class="form-group">
            <ta-dropdown
              label="Story"
              [items]="storyItems"
              [selectedValue]="taskForm.get('storyId')?.value"
              (select)="onStorySelect($event)"
              placeholder="Select a story">
            </ta-dropdown>
          </div>
        </div>

        <!-- Row 2: Status, Priority, Assignee -->
        <div class="form-row">
          <div class="form-group">
            <ta-dropdown
              label="Status"
              [items]="(statusItems$ | async) || []"
              [selectedValue]="taskForm.get('statusId')?.value"
              (select)="onStatusSelect($event)"
              placeholder="Select a status">
            </ta-dropdown>
          </div>
          <div class="form-group">
            <ta-dropdown
              label="Priority"
              [items]="(priorityItems$ | async) || []"
              [selectedValue]="taskForm.get('priorityId')?.value"
              (select)="onPrioritySelect($event)"
              placeholder="Select a priority">
            </ta-dropdown>
          </div>
          <div class="form-group">
            <ta-dropdown
              label="Assignee"
              [items]="assigneeItems"
              [selectedValue]="taskForm.get('assigneeId')?.value"
              (select)="onAssigneeSelect($event)"
              placeholder="Select a user">
            </ta-dropdown>
          </div>
        </div>

        <!-- Row 3: Creation Date, Due Date -->
        <div class="form-row two-cols">
          <div class="form-group">
            <ta-date
              label="Creation Date"
              formControlName="startDateTime"
              placeholder="Select start date"
              name="startDateTime">
            </ta-date>
          </div>
          <div class="form-group">
            <ta-date
              label="Due Date"
              formControlName="endDateTime"
              placeholder="Select end date"
              name="endDateTime">
            </ta-date>
          </div>
        </div>

        <!-- Row 4: Title -->
        <div class="form-row full-width">
          <div class="form-group">
            <ta-input
              label="Title"
              formControlName="title"
              placeholder="Enter task title"
              name="title">
            </ta-input>
          </div>
        </div>

        <!-- Row 5: Description -->
          <div class="form-row full-width">
            <div class="form-group">
              <ta-input
                label="Description"
                formControlName="description"
                placeholder="Enter description"
                name="description"
                [multiline]="true"
                [rows]="6">
              </ta-input>
            </div>
          </div>
      </form>
      </ta-modal>
    </section>
  `,
})
export class TaskAssignmentComponent {
  private readonly fb = inject(FormBuilder);
  private readonly projectsService = inject(ProjectsService);
  private readonly phasesService = inject(PhasesService);
  private readonly storiesApi = inject(StoriesApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly tasksService = inject(TasksService);
  private readonly logger = inject(LoggerService);

  showCreateModal = false;
  editMode = false;
  editingTask: TaskItem | null = null;

  tasks$: Observable<TaskItem[]> = this.tasksService.tasks$;
  loading$: Observable<boolean> = this.tasksService.loading$;
  error$: Observable<string | null> = this.tasksService.error$;

  columns: GridColumn[] = [
    { field: 'taskItemId', header: 'Task ID', width: '90px', sortable: true, visible: false },
    { field: 'title', header: 'Title', sortable: true },
    { field: 'description', header: 'Description', visible: false },
    { field: 'storyId', header: 'Story ID', width: '90px', sortable: true, visible: false },
    { field: 'storyTitle', header: 'Story', sortable: true },
    { field: 'phaseName', header: 'Phase', sortable: true },
    { field: 'projectName', header: 'Project', sortable: true },
    { field: 'statusId', header: 'Status ID', width: '90px', sortable: true, visible: false },
    { field: 'statusName', header: 'Status', width: '140px', sortable: true },
    { field: 'priorityId', header: 'Priority ID', width: '100px', sortable: true, visible: false },
    { field: 'priorityName', header: 'Priority', width: '120px', sortable: true },
    { field: 'assignedToUserId', header: 'Assignee ID', width: '110px', sortable: true, visible: false },
    { field: 'assignedToUserName', header: 'Assignee', sortable: true },
    { field: 'dueDate', header: 'Due Date', width: '180px', sortable: true },
    { field: 'createdByUserId', header: 'Created By ID', width: '120px', sortable: true, visible: false },
    { field: 'createdByUserName', header: 'Created By', width: '140px', sortable: true, visible: false },
    { field: 'createdOn', header: 'Created On', width: '180px', sortable: true, visible: false },
    { field: 'modifiedOn', header: 'Modified On', width: '180px', sortable: true, visible: false },
    { field: 'isDeleted', header: 'Is Deleted', width: '110px', sortable: true, visible: false },
    { field: 'actions', header: 'Actions', width: '120px', type: 'action' }
  ];

  // Form
  taskForm = this.fb.group({
    projectId: [null as number | null],
    phaseId: [null as number | null],
    storyId: [null as number | null, Validators.required],
    assigneeId: [null as number | null, Validators.required],
    statusId: [null as number | null, Validators.required],
    priorityId: [null as number | null, Validators.required],
    title: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    startDateTime: [''],
    endDateTime: ['', Validators.required],
  });

  // Dropdown data
  projects$: Observable<Project[]> = this.projectsService.projects$;
  projectItems$: Observable<DropdownItem[]> = this.projects$.pipe(
    map(projects => projects.map(p => ({ label: p.name, value: p.projectId })))
  );

  phases$: Observable<Phase[]> = this.phasesService.phases$;
  phaseItems$: Observable<DropdownItem[]> = this.phases$.pipe(
    map(phases => phases.map(ph => ({ label: ph.name, value: ph.phaseId })))
  );

  storyItems: DropdownItem[] = [];
  assigneeItems: DropdownItem[] = [];

  statusItems$: Observable<DropdownItem[]> = this.tasksService.taskStatuses$.pipe(
    map(statuses => statuses.map(s => ({ label: s.name, value: s.statusId })))
  );

  priorityItems$: Observable<DropdownItem[]> = this.tasksService.taskPriorities$.pipe(
    map(priorities => priorities.map(p => ({ label: p.name, value: p.priorityId })))
  );

  constructor() {
    this.projectsService.loadProjects();
    this.phasesService.loadPhases();
    this.tasksService.loadTasks();
    this.tasksService.loadTaskStatuses();
    this.tasksService.loadTaskPriorities();
    this.usersApi.getUsers().subscribe({
      next: (users: SystemUser[]) => {
        this.assigneeItems = users.map(u => ({ label: u.name ?? u.email, value: u.userId }));
      },
      error: (err) => {
        this.logger.error('Failed to load users', err);
        this.assigneeItems = [];
      }
    });
  }

  onEdit(item: TaskItem): void {
    this.showCreateModal = true;
    this.editMode = true;
    this.editingTask = item;
    // Prefill available fields; IDs for project/phase may not be present in grid item
    this.taskForm.patchValue({
      title: item.title,
      description: item.description,
      assigneeId: item.assignedToUserId,
      statusId: item.statusId,
      priorityId: item.priorityId,
      endDateTime: item.dueDate ?? ''
    });
  }

  onDelete(item: TaskItem): void {
    if (!confirm(`Delete task "${item.title}"?`)) return;
    const id = item.taskItemId;
    this.tasksService.deleteTask(id).subscribe({
      next: () => {
        this.logger.log('Task deleted', { id });
      },
      error: (err) => {
        this.logger.error('Failed to delete task', err);
        alert('Failed to delete task. Please try again.');
      }
    });
  }

  openCreateModal(): void {
    this.showCreateModal = true;
    this.editMode = false;
    this.editingTask = null;
    this.taskForm.reset();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.taskForm.reset();
    this.editMode = false;
    this.editingTask = null;
  }

  onProjectSelect(projectId: number): void {
    this.taskForm.patchValue({ projectId, phaseId: null, storyId: null });
    this.phasesService.loadPhasesByProject(projectId);
    this.storyItems = [];
  }

  onPhaseSelect(phaseId: number): void {
    this.taskForm.patchValue({ phaseId, storyId: null });
    this.storiesApi.getStoriesByPhase(phaseId).subscribe({
      next: (stories: Story[]) => {
        this.storyItems = stories.map(s => ({ label: s.title, value: s.storyId }));
      },
      error: (err) => {
        this.logger.error('Failed to load stories for phase', err);
        this.storyItems = [];
      }
    });
  }

  onStorySelect(storyId: number): void {
    this.taskForm.patchValue({ storyId });
  }

  onAssigneeSelect(userId: number): void {
    this.taskForm.patchValue({ assigneeId: userId });
  }

  onStatusSelect(statusId: number): void {
    this.taskForm.patchValue({ statusId });
  }

  onPrioritySelect(priorityId: number): void {
    this.taskForm.patchValue({ priorityId });
  }

  onSubmit(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }
    const v = this.taskForm.value;
    const payload = {
      title: v.title!,
      description: v.description || '',
      storyId: v.storyId!,
      statusId: v.statusId!,
      priorityId: v.priorityId!,
      assignedToUserId: v.assigneeId!,
      dueDate: v.endDateTime!,
    };
    if (this.editMode && this.editingTask?.taskItemId) {
      this.tasksService.updateTask(this.editingTask.taskItemId, payload).subscribe({
        next: () => {
          this.logger.log('Task updated successfully');
          this.closeCreateModal();
        },
        error: (err) => {
          this.logger.error('Failed to update task', err);
        }
      });
    } else {
      this.tasksService.createTask(payload).subscribe({
        next: () => {
          this.logger.log('Task created successfully');
          this.closeCreateModal();
        },
        error: (err) => {
          this.logger.error('Failed to create task', err);
        }
      });
    }
  }

  onPageChange(event: { pageIndex: number; pageSize: number }): void {
    // Handle page change if needed
    console.log('Tasks page changed:', event);
  }

  exportToExcel(): void {
    // Get all tasks from the service
    this.tasksService.tasks$.subscribe(tasks => {
      if (!tasks || tasks.length === 0) {
        this.logger.log('No tasks to export');
        return;
      }
      
      // Prepare data for export - convert tasks to simple objects with readable headers
      const exportData = tasks.map(task => ({
        'Task ID': task.taskItemId,
        'Title': task.title,
        'Description': task.description,
        'Story': task.storyTitle,
        'Phase': task.phaseName,
        'Project': task.projectName,
        'Status': task.statusName,
        'Priority': task.priorityName,
        'Assignee': task.assignedToUserName,
        'Due Date': task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '',
        'Created By': task.createdByUserName,
        'Created On': task.createdOn ? new Date(task.createdOn).toLocaleDateString() : '',
        'Modified On': task.modifiedOn ? new Date(task.modifiedOn).toLocaleDateString() : ''
      }));
      
      // Create worksheet
      const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
      
      // Create workbook
      const workbook: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Tasks');
      
      // Adjust column widths
      const range = XLSX.utils.decode_range(worksheet['!ref'] as string);
      const cols = [];
      for (let C = range.s.c; C <= range.e.c; ++C) {
        cols[C] = { width: 20 }; // Set default width
      }
      worksheet['!cols'] = cols;
      
      // Save the file
      XLSX.writeFile(workbook, 'tasks_export.xlsx');
      
      this.logger.log('Tasks exported to Excel successfully');
    });
  }
}