import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiButtonComponent } from '../../../shared/components/ui-button/ui-button.component';
import { UiDateComponent } from '../../../shared/components/ui-date/ui-date.component';
import { ProjectsApiService, Project } from '../../projects/projects-api.service';
import { TasksApiService, TaskItem } from '../../tasks/tasks-api.service';
import { TimeLogService, TimeLogEntry, TimeLogDetail } from '../time-log.service';

interface PopupTimeLogDetail {
  projectId: number;
  taskId: number;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-time-log-popup',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    UiButtonComponent,
    UiDateComponent
  ],
  templateUrl: './time-log-popup.component.html',
  styleUrls: ['./time-log-popup.component.scss']
})
export class TimeLogPopupComponent implements OnInit {
  @Input() isDetailView: boolean = false;
  @Input() selectedDate: string = '';
  @Output() onClose = new EventEmitter<void>();
  @Output() onSave = new EventEmitter<any>();

  currentDate: Date = new Date();
  timeLogDetails: PopupTimeLogDetail[] = [];
  
  projects: Project[] = [];
  allTasks: TaskItem[] = [];
  filteredTasks: TaskItem[] = [];

  gridColumns: any = [
    { field: 'projectId', header: 'Project', type: 'select', options: [], width: '25%' },
    { field: 'taskId', header: 'Task', type: 'select', options: [], width: '25%' },
    { field: 'startTime', header: 'Start Time', type: 'time', width: '25%' },
    { field: 'endTime', header: 'End Time', type: 'time', width: '25%' }
  ];

  constructor(
    private projectsApiService: ProjectsApiService,
    private tasksApiService: TasksApiService,
    private timeLogService: TimeLogService
  ) {}

  close(): void {
    this.onClose.emit();
  }

  save(): void {
    // Transform the time log details to match the expected interface
    const transformedDetails = this.timeLogDetails.map(detail => ({
      taskId: detail.taskId,
      taskTitle: this.getTaskTitleById(detail.taskId) || 'Unknown Task',
      startTime: detail.startTime,
      endTime: detail.endTime,
      notes: `Time entry for project ${this.getProjectNameById(detail.projectId)} task ${this.getTaskTitleById(detail.taskId)}`
    }));
    
    const timeLogEntry = {
      date: this.currentDate,
      details: transformedDetails
    };
    this.onSave.emit(timeLogEntry);
  }

  getTaskTitleById(taskId: number): string {
    const task = this.allTasks.find(t => t.taskItemId === taskId);
    return task ? task.title : 'Unknown Task';
  }

  addRow(): void {
    this.timeLogDetails.push({
      projectId: 0,
      taskId: 0,
      startTime: '09:00',
      endTime: '10:00'
    });
  }

  removeRow(index: number): void {
    this.timeLogDetails.splice(index, 1);
  }

  onGridChange(event: { row: any, index: number, value: any, column: string }): void {
    // Update the specific field in the time log details
    if (event.index >= 0 && event.index < this.timeLogDetails.length) {
      const detail = this.timeLogDetails[event.index];
      if (event.column === 'projectId') {
        detail.projectId = event.value;
        // Reset task when project changes
        detail.taskId = 0;
        this.updateFilteredTasks(event.index, event.value);
      } else if (event.column === 'taskId') {
        detail.taskId = event.value;
      } else if (event.column === 'startTime') {
        detail.startTime = event.value;
      } else if (event.column === 'endTime') {
        detail.endTime = event.value;
      }
    }
  }

  updateFilteredTasks(rowIndex: number, projectId: number): void {
    this.loadTasksByProject(projectId);
  }

  ngOnInit(): void {
    this.loadProjects();
    
    // If in detail view mode, load existing time log data
    if (this.isDetailView && this.selectedDate) {
      this.loadExistingTimeLog();
    } else {
      // For add mode, initialize with empty row
      this.addRow();
    }
  }

  loadProjects(): void {
    this.projectsApiService.getProjects().subscribe({
      next: (projects) => {
        this.projects = projects;
        // Update grid column options for projects
        this.gridColumns[0].options = this.projects.map(p => ({ id: p.projectId, name: p.name }));
      },
      error: (error) => {
        console.error('Error loading projects:', error);
      }
    });
  }

  loadTasksByProject(projectId: number): void {
    if (projectId) {
      // Use the specific API endpoint to get tasks by project ID
      this.tasksApiService.getTasksByProject(projectId).subscribe({
        next: (projectTasks) => {
          this.allTasks = projectTasks;
          this.filteredTasks = projectTasks;
          
          // Update grid column options for tasks
          this.gridColumns[1].options = this.filteredTasks.map(t => ({
            taskItemId: t.taskItemId,
            title: t.title
          }));
        },
        error: (error) => {
          console.error('Error loading tasks for project:', error);
          // Fallback to getAllTasks if the specific API fails
          this.tasksApiService.getAllTasks().subscribe({
            next: (allTasks) => {
              this.allTasks = allTasks;
              const selectedProjectName = this.getProjectNameById(projectId);
              this.filteredTasks = allTasks.filter(task => 
                task.projectName && task.projectName.toLowerCase() === selectedProjectName.toLowerCase()
              );
              
              // Update grid column options for tasks
              this.gridColumns[1].options = this.filteredTasks.map(t => ({
                taskItemId: t.taskItemId,
                title: t.title
              }));
            },
            error: (fallbackError) => {
              console.error('Error loading tasks with fallback:', fallbackError);
              this.filteredTasks = [];
              this.gridColumns[1].options = [];
            }
          });
        }
      });
    } else {
      this.filteredTasks = [];
      this.gridColumns[1].options = [];
    }
  }

  getProjectNameById(projectId: number): string {
    const project = this.projects.find(p => p.projectId === projectId);
    return project ? project.name : '';
  }

  loadExistingTimeLog(): void {
    if (!this.selectedDate) return;
    
    // Convert date format from DD/MM/YYYY to YYYY-MM-DD for API call
    const [day, month, year] = this.selectedDate.split('/');
    const apiDate = `${year}-${month}-${day}`;
    
    this.timeLogService.getTimeLogByDate(apiDate).subscribe({
      next: (timeLog: TimeLogEntry) => {
        // Convert the time log details to popup format
        this.timeLogDetails = timeLog.details.map(detail => ({
          projectId: 0, // Will need to map from task/project data
          taskId: detail.taskId,
          startTime: detail.startTime,
          endTime: detail.endTime
        }));
        
        // Set the current date
        this.currentDate = new Date(timeLog.date);
        
        console.log('Loaded existing time log:', timeLog);
      },
      error: (error) => {
        console.error('Error loading existing time log:', error);
        // Initialize with empty row if no data found
        this.addRow();
      }
    });
  }
}