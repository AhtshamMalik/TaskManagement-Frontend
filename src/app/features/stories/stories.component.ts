import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GridComponent, GridColumn } from '../../shared/components/ui-grid/grid.component';
import { StoriesService, Story } from './stories.service';
import { ProjectsService } from '../projects/projects.service';
import { PhasesService } from '../phases/phases.service';
import { DropdownComponent, DropdownItem } from '../../shared/components/ui-dropdown/dropdown.component';
import { UiInputComponent } from '../../shared/components/ui-input/ui-input.component';
import { ModalComponent } from '../../shared/components/ui-modal/modal.component';
import { UiButtonComponent } from '../../shared/components/ui-button/ui-button.component';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LoggerService } from '../../core/logger.service';
import { Observable } from 'rxjs';
import { map, take } from 'rxjs/operators';

@Component({
  selector: 'ta-stories',
  standalone: true,
  imports: [CommonModule, GridComponent, DropdownComponent, UiInputComponent, ModalComponent, UiButtonComponent, ReactiveFormsModule],
  templateUrl: './stories.component.html',
  styleUrls: ['./stories.component.scss'],
})
export class StoriesComponent {
  private readonly storiesService = inject(StoriesService);
  private readonly projectsService = inject(ProjectsService);
  private readonly phasesService = inject(PhasesService);
  private readonly fb = inject(FormBuilder);
  private readonly logger = inject(LoggerService);

  stories$: Observable<Story[]> = this.storiesService.stories$;
  loading$: Observable<boolean> = this.storiesService.loading$;
  error$: Observable<string | null> = this.storiesService.error$;

  columns: GridColumn[] = [
    { field: 'storyId', header: 'ID', width: '80px', sortable: true, visible: false },
    { field: 'title', header: 'Title', sortable: true },
    { field: 'description', header: 'Description', visible: false }, // Hidden
    { field: 'phaseName', header: 'Phase', sortable: true },
    { field: 'projectName', header: 'Project', sortable: true },
    { field: 'createdOn', header: 'Created On', width: '180px', sortable: true },
    { field: 'isDeleted', header: 'Is Deleted', width: '100px', visible: false },
    { field: 'actions', header: 'Actions', width: '120px', type: 'action', actions: ['edit', 'delete'] }
  ];

  editingStory: Story | null = null;

  constructor() {
    this.storiesService.loadStories();
    this.projectsService.loadProjects();
  }

  // Create Story Modal State
  showCreateModal = false;

  // Dropdown data
  projects$ = this.projectsService.projects$;
  projectItems$: Observable<DropdownItem[]> = this.projects$.pipe(
    map(projects => projects.map(p => ({ label: p.name, value: p.projectId })))
  );
  phaseItems$: Observable<DropdownItem[]> = this.phasesService.phases$.pipe(
    map(phases => phases.map(ph => ({ label: ph.name, value: ph.phaseId })))
  );

  // Form
  storyForm = this.fb.group({
    projectId: [null as number | null, Validators.required],
    phaseId: [null as number | null, Validators.required],
    title: ['', [Validators.required, Validators.minLength(2)]],
    description: ['']
  });

  openCreateModal(): void {
    this.showCreateModal = true;
    this.editingStory = null;
    this.storyForm.reset();
    // No phases loaded until a project is selected
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.storyForm.reset();
    this.editingStory = null;
    // Reset phases list state back to full or none as per service usage
  }

  onProjectSelect(projectId: number): void {
    this.storyForm.patchValue({ projectId, phaseId: null });
    this.phasesService.loadPhasesByProject(projectId);
  }

  onPhaseSelect(phaseId: number): void {
    this.storyForm.patchValue({ phaseId });
  }

  onSubmit(): void {
    if (!this.storyForm.valid) {
      this.storyForm.markAllAsTouched();
      return;
    }
    const value = this.storyForm.value;
    const payload = {
      phaseId: value.phaseId!,
      title: value.title!,
      description: value.description || ''
    };
    
    if (this.editingStory) {
      // Update existing story
      this.storiesService.updateStory(this.editingStory.storyId, payload).subscribe({
        next: () => {
          this.logger.log('Story updated successfully');
          this.closeCreateModal();
        },
        error: (err) => {
          this.logger.error('Failed to update story', err);
        }
      });
    } else {
      // Create new story
      this.storiesService.createStory(payload).subscribe({
        next: () => {
          this.logger.log('Story created successfully');
          this.closeCreateModal();
        },
        error: (err) => {
          this.logger.error('Failed to create story', err);
        }
      });
    }
  }

  onEdit(story: Story): void {
    this.showCreateModal = true;
    this.editingStory = story;
    
    // Set the form values directly - we'll use the phaseId to load the correct project phases
    this.storyForm.patchValue({
      phaseId: story.phaseId,
      title: story.title,
      description: story.description || ''
    });
    
    // Load all phases to find the project ID for this phase
    this.phasesService.loadPhases();
    this.phasesService.phases$.pipe(take(1)).subscribe(phases => {
      const phase = phases.find(p => p.phaseId === story.phaseId);
      if (phase) {
        this.storyForm.patchValue({ projectId: phase.projectId });
        // Load phases for the project to populate dropdown
        this.phasesService.loadPhasesByProject(phase.projectId);
      }
    });
  }

  onDelete(story: Story): void {
    if (confirm(`Are you sure you want to delete story "${story.title}"?`)) {
      this.storiesService.deleteStory(story.storyId).subscribe({
        next: () => {
          this.logger.log('Story deleted successfully');
        },
        error: (err: any) => {
          this.logger.error('Failed to delete story', err);
          alert('Failed to delete story. Please try again.');
        }
      });
    }
  }

  onPageChange(event: { pageIndex: number; pageSize: number }): void {
    // Handle page change if needed
    console.log('Stories page changed:', event);
  }
}