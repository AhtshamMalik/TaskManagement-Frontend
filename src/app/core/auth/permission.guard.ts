import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { PermissionService } from './permission.service';

@Injectable({
  providedIn: 'root'
})
export class PermissionGuard implements CanActivate {
  constructor(
    private permissionService: PermissionService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    // Check if the user has permission to view this route
    const hasPermission = this.permissionService.canView(state.url);
    
    if (!hasPermission) {
      // Redirect to dashboard or show unauthorized page
      console.warn(`Access denied to route: ${state.url}`);
      this.router.navigate(['/dashboard']).then();
      return false;
    }
    
    return true;
  }
}