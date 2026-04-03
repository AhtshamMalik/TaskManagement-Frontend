import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { 
    path: 'login', 
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  { 
    path: 'dashboard', 
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard] 
  },
  {
    path: 'tasks',
    loadComponent: () => import('./features/tasks/task-assignment/task-assignment.component').then(m => m.TaskAssignmentComponent),
    canActivate: [authGuard]
  },
  { 
    path: 'projects', 
    loadComponent: () => import('./features/projects/projects.component').then(m => m.ProjectsComponent),
    canActivate: [authGuard] 
  },
  { 
    path: 'phases', 
    loadComponent: () => import('./features/phases/phases.component').then(m => m.PhasesComponent),
    canActivate: [authGuard] 
  },
  { 
    path: 'stories', 
    loadComponent: () => import('./features/stories/stories.component').then(m => m.StoriesComponent),
    canActivate: [authGuard] 
  },
  { 
    path: 'timelog', 
    loadComponent: () => import('./features/timelog/time-log.component').then(m => m.TimeLogComponent),
    canActivate: [authGuard] 
  },
  { 
    path: 'time-log', 
    loadComponent: () => import('./features/timelog/time-log.component').then(m => m.TimeLogComponent),
    canActivate: [authGuard] 
  },
  { 
    path: 'mark-attendance', 
    loadComponent: () => import('./features/mark-attendance/mark-attendance.component').then(m => m.MarkAttendanceComponent),
    canActivate: [authGuard] 
  },
  { 
    path: 'reports/attendance', 
    loadComponent: () => import('./features/reports/attendance-report/attendance-report.component').then(m => m.AttendanceReportComponent),
    canActivate: [authGuard] 
  },
  { 
    path: '**', 
    redirectTo: 'login' 
  },
];
