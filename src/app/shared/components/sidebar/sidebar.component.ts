import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/auth/permission.service';

@Component({
  selector: 'ta-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
})
export class SidebarComponent {
  readonly auth = inject(AuthService);
  readonly permissionService = inject(PermissionService);
  private readonly router = inject(Router);

  open = true;

  toggle(): void {
    this.open = !this.open;
  }

  isActiveRoute(route: string): boolean {
    return this.router.url.startsWith(route);
  }

  hasPermission(url: string): boolean {
    return this.permissionService.canView(url);
  }

  getAvailableMenus() {
    return this.permissionService.getAvailableMenus();
  }

  getUserInitials(): string {
    const user = this.auth.currentUser;
    if (user && user.email) {
      const nameParts = user.email.split('@')[0].split('.');
      const initials = nameParts.map(part => part.charAt(0).toUpperCase()).join('');
      return initials.substring(0, 2);
    }
    return 'U';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}