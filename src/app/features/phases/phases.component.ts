import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DropdownComponent, DropdownItem } from '../../shared/components/ui-dropdown/dropdown.component';
import { UiInputComponent } from '../../shared/components/ui-input/ui-input.component';
import { UiDateComponent } from '../../shared/components/ui-date/ui-date.component';
import { UiButtonComponent } from '../../shared/components/ui-button/ui-button.component';
import { ModalComponent } from '../../shared/components/ui-modal/modal.component';
import { GridComponent, GridColumn } from '../../shared/components/ui-grid/grid.component';
import { ProjectsService, Project } from '../projects/projects.service';
import { PhasesService, Phase, CreatePhaseRequest } from './phases.service';
import { Observable, combineLatest, map } from 'rxjs';
import { LoggerService } from '../../core/logger.service';

@Component({
  selector: 'ta-phases',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownComponent,
    UiInputComponent,
    UiDateComponent,
    UiButtonComponent,
    ModalComponent,
    GridComponent
  ],
  templateUrl: './phases.component.html',
  styleUrls: ['./phases.component.scss'],
})
export class PhasesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly projectsService = inject(ProjectsService);
  private readonly phasesService = inject(PhasesService);
  private readonly logger = inject(LoggerService);

  projects$: Observable<Project[]> = this.projectsService.projects$;
  phases$: Observable<Phase[]> = this.phasesService.phases$;
  loading$: Observable<boolean> = this.phasesService.loading$;
  error$: Observable<string | null> = this.phasesService.error$;

  // Combined observable for project dropdown items
  projectItems$: Observable<DropdownItem[]> = this.projects$.pipe(
    map(projects => projects.map(project => ({
      label: project.name,
      value: project.projectId
    })))
  );

  showCreateModal = false;
  selectedProjectId: number | null = null;
  editMode = false;
  editingPhase: Phase | null = null;

  // Form for creating new phase
  phaseForm = this.fb.group({
    projectId: [null as number | null, Validators.required],
    name: ['', [Validators.required, Validators.minLength(2)]],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required]
  });

  columns: GridColumn[] = [
    { field: 'phaseId', header: 'ID', width: '80px', sortable: true, visible: false },
    { field: 'name', header: 'Phase Name', sortable: true },
    { field: 'projectName', header: 'Project', sortable: true },
    { field: 'startDate', header: 'Start Date', width: '160px', sortable: true },
    { field: 'endDate', header: 'End Date', width: '160px', sortable: true },
    { field: 'createdOn', header: 'Created On', width: '180px', sortable: true, visible: false },
    { field: 'isDeleted', header: 'Is Deleted', width: '100px', visible: false },
    { field: 'actions', header: 'Actions', width: '120px', type: 'action' },
  ];

  constructor() {
    this.loadData();
  }

  loadData(): void {
    this.projectsService.loadProjects();
    this.phasesService.loadPhases();
  }

  onProjectSelect(projectId: number): void {
    this.phaseForm.patchValue({ projectId });
    this.selectedProjectId = projectId;
    // Optionally load phases for selected project
    // this.phasesService.loadPhasesByProject(projectId);
  }

  openCreateModal(): void {
    this.editMode = false;
    this.editingPhase = null;
    this.showCreateModal = true;
    this.phaseForm.reset();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.phaseForm.reset();
    this.editMode = false;
    this.editingPhase = null;
    this.selectedProjectId = null;
  }

  onSubmit(): void {
    if (this.phaseForm.valid) {
      const formValue = this.phaseForm.value;
      const normalizeDate = (v: unknown): string | null => {
        if (!v) return null;
        if (v instanceof Date) {
          return v.toISOString().split('T')[0];
        }
        const s = String(v);
        // Handle ISO strings with time component
        const parts = s.split('T');
        return (parts[0] || s) || null;
      };
      const request: CreatePhaseRequest = {
        projectId: formValue.projectId!,
        name: formValue.name!,
        startDate: normalizeDate(formValue.startDate),
        endDate: normalizeDate(formValue.endDate),
        sortOrder: 0 // Default sort order
      };

      if (this.editMode && this.editingPhase) {
        const updatePayload: Partial<CreatePhaseRequest> = {
          projectId: request.projectId,
          name: request.name,
          startDate: request.startDate,
          endDate: request.endDate,
          sortOrder: this.editingPhase.sortOrder
        };

        this.phasesService.updatePhase(this.editingPhase.phaseId, updatePayload).subscribe({
          next: () => {
            this.logger.log('Phase updated successfully');
            this.closeCreateModal();
          },
          error: (error) => {
            this.logger.error('Failed to update phase', error);
          }
        });
      } else {
        this.phasesService.createPhase(request).subscribe({
          next: () => {
            this.logger.log('Phase created successfully');
            this.closeCreateModal();
          },
          error: (error) => {
            this.logger.error('Failed to create phase', error);
          }
        });
      }
    } else {
      this.logger.warn('Form is invalid', this.phaseForm.errors);
      this.phaseForm.markAllAsTouched();
    }
  }

  onEdit(phase: Phase): void {
    this.editMode = true;
    this.editingPhase = phase;
    this.showCreateModal = true;
    this.selectedProjectId = phase.projectId;
    const normalizeDateForForm = (v: string | null): string => {
      if (!v) return '';
      const parts = v.split('T');
      return parts[0] || v;
    };
    this.phaseForm.patchValue({
      projectId: phase.projectId,
      name: phase.name,
      startDate: normalizeDateForForm(phase.startDate),
      endDate: normalizeDateForForm(phase.endDate)
    });
  }

  onDelete(phase: Phase): void {
    if (confirm(`Are you sure you want to delete phase "${phase.name}"?`)) {
      this.phasesService.deletePhase(phase.phaseId).subscribe({
        next: () => {
          this.logger.log('Phase deleted successfully');
        },
        error: (error) => {
          this.logger.error('Failed to delete phase', error);
        }
      });
    }
  }

  onPageChange(event: { pageIndex: number; pageSize: number }): void {
    // Handle page change if needed
    console.log('Phases page changed:', event);
  }
}