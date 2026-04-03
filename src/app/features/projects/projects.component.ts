import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GridComponent, GridColumn } from '../../shared/components/ui-grid/grid.component';
import { ModalComponent } from '../../shared/components/ui-modal/modal.component';
import { UiButtonComponent } from '../../shared/components/ui-button/ui-button.component';
import { ProjectsService, Project } from './projects.service';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from '../../core/logger.service';
import { ProjectValidators } from './project-validators';

@Component({
  selector: 'ta-projects',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, GridComponent, ModalComponent, UiButtonComponent],
  templateUrl: './projects.component.html',
  styleUrls: ['./projects.component.scss'],
})
export class ProjectsComponent {
  private readonly fb = inject(FormBuilder);
  private readonly projectsService = inject(ProjectsService);
  private readonly logger = inject(LoggerService);

  projects$: Observable<Project[]> = this.projectsService.projects$;

  // Debug observable to log data changes
  projectsWithDebug$ = this.projects$.pipe(
    tap(projects => {
      this.logger.log('Projects data for grid', projects);
      if (projects && projects.length > 0) {
        this.logger.log('First project sample', {
          project: projects[0],
          projectId: projects[0].projectId,
          projectIdType: typeof projects[0].projectId,
          allKeys: Object.keys(projects[0])
        });
      }
    })
  );
  loading$: Observable<boolean> = this.projectsService.loading$;
  error$: Observable<string | null> = this.projectsService.error$;

  columns: GridColumn[] = [
    { field: 'projectId', header: 'ID', width: '80px', sortable: true, visible: false },
    { field: 'name', header: 'Name', sortable: true },
    { field: 'description', header: 'Description', visible: false }, // Hidden
    { field: 'createdAt', header: 'Created At', width: '180px', visible: false },
    { field: 'actions', header: 'Actions', width: '120px', type: 'action' },
  ];

  newProjectForm = this.fb.group({
    name: ['', [Validators.required]],
    description: [''],
  });

  editProjectForm = this.fb.group({
    name: ['', [Validators.required]],
    description: [''],
  });

  showModal = false;
  showEditModal = false;
  editingProject: Project | null = null;

  constructor() {
    // Projects are now loaded automatically by the service
  }

  reload(): void {
    this.projectsService.loadProjects();
  }

  openAdd(): void {
    this.newProjectForm.reset();
    this.showModal = true;
  }

  onSave(): void {
    if (this.newProjectForm.invalid) return;
    const { name, description } = this.newProjectForm.value;
    this.projectsService.createProject({
      name: name as string,
      description: description as string
    }).subscribe({
      next: () => {
        this.showModal = false;
        this.newProjectForm.reset();
      },
      error: (error) => {
        this.logger.error('Failed to create project', error);
        // Error is already handled by the service
      }
    });
  }

  onEdit(item: Project): void {
    this.logger.log('Editing project', {
      item,
      projectId: item.projectId,
      projectIdType: typeof item.projectId,
      hasValidId: !!(item.projectId && item.projectId > 0),
      allKeys: Object.keys(item),
      itemStringified: JSON.stringify(item)
    });

    // Validate if project can be edited
    const validation = ProjectValidators.canEditProject(item);
    if (!validation.isValid) {
      alert(validation.errorMessage);
      this.logger.error('Cannot edit project: validation failed', {
        project: item,
        validation
      });
      return;
    }

    this.editingProject = item;
    this.editProjectForm.patchValue({
      name: item.name,
      description: item.description || ''
    });
    this.showEditModal = true;
  }

  onEditSave(): void {
    // Form validation
    const formValidation = ProjectValidators.validateProjectForm(this.editProjectForm.value);
    if (!formValidation.isValid) {
      this.logger.error('Edit form validation failed', {
        formValue: this.editProjectForm.value,
        errors: this.editProjectForm.errors,
        validation: formValidation
      });
      alert(formValidation.errorMessage || 'Please check the form and try again.');
      return;
    }

    // Since we already validated ProjectId in onEdit(), this should never fail
    // But keeping as safety check
    if (!this.editingProject) {
      this.logger.error('Unexpected error: No project selected for editing');
      alert('An unexpected error occurred. Please try again.');
      this.showEditModal = false;
      this.editingProject = null;
      return;
    }

    // Validate and parse ProjectId
    const idValidation = ProjectValidators.validateAndParseProjectId(this.editingProject.projectId);
    if (!idValidation.isValid) {
      this.logger.error('ProjectId validation failed', {
        editingProject: this.editingProject,
        validation: idValidation
      });
      alert(idValidation.errorMessage || 'Invalid project ID. Please refresh and try again.');
      this.showEditModal = false;
      this.editingProject = null;
      return;
    }

    const { name, description } = this.editProjectForm.value;
    this.logger.log('Updating project', { id: idValidation.projectId, name, description });

    this.projectsService.updateProject(idValidation.projectId!, {
      name: name as string,
      description: description as string
    }).subscribe({
      next: () => {
        this.showEditModal = false;
        this.editingProject = null;
        this.editProjectForm.reset();
      },
      error: (error) => {
        this.logger.error('Failed to update project', error);
        alert('Failed to update project. Please try again.');
      }
    });
  }

  onDelete(item: Project): void {
    const validation = ProjectValidators.canDeleteProject(item);
    if (!validation.isValid) {
      this.logger.error('Delete validation failed', {
        item,
        validation
      });
      alert(validation.errorMessage || 'Cannot delete this project.');
      return;
    }

    if (!confirm(`Are you sure you want to delete project "${item.name}"?`)) {
      return;
    }

    // Since validation passed, we know ProjectId is valid
    const idValidation = ProjectValidators.validateAndParseProjectId(item.projectId);
    if (!idValidation.isValid) {
      // This should never happen since canDeleteProject() validates it
      this.logger.error('Unexpected ProjectId validation failure in delete', {
        item,
        validation: idValidation
      });
      alert('An unexpected error occurred. Please refresh and try again.');
      return;
    }

    this.logger.log('Deleting project', { id: idValidation.projectId, name: item.name });
    this.projectsService.deleteProject(idValidation.projectId!).subscribe({
      next: () => {
        this.logger.log('Project deleted successfully', item);
      },
      error: (error) => {
        this.logger.error('Failed to delete project', error);
        alert('Failed to delete project. Please try again.');
      }
    });
  }

  onRow(item: Project): void {
    // placeholder: open details or navigate
    this.logger.log('Row clicked', item);
  }

  onPageChange(event: { pageIndex: number; pageSize: number }): void {
    // Handle page change if needed
    console.log('Projects page changed:', event);
  }
}