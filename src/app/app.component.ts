import { Component, inject, ViewChild } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/auth/auth.service';
import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { ThemeToggleComponent } from './shared/components/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, ThemeToggleComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  @ViewChild('sidebar') private sidebar?: SidebarComponent;

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  toggleSidebar(): void {
    this.sidebar?.toggle();
  }

  shouldShowSidebar(): boolean {
    return this.auth.isAuthenticated() && this.router.url !== '/login';
  }
}