import { Injectable } from '@angular/core';
import { TokenStorageService } from './token-storage.service';

export interface MenuItemPermission {
  menuId: number;
  menuName: string;
  menuUrl: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  private permissions: MenuItemPermission[] = [];

  // Map frontend routes to backend menu URLs when they differ
  private readonly urlAliases: Record<string, string> = {
    '/mark-attendance': '/menu-attendance',
  };

  constructor(private tokenStorage: TokenStorageService) {
    this.loadPermissions();
  }

  private loadPermissions(): void {
    const token = this.tokenStorage.getToken();
    if (token) {
      try {
        const decodedToken = this.decodeJwtToken(token);
        if (decodedToken.permissions) {
          // Decode the JSON string containing permissions
          this.permissions = JSON.parse(decodedToken.permissions) as MenuItemPermission[];
        }
      } catch (error) {
        console.error('Error parsing permissions from JWT token:', error);
        this.permissions = [];
      }
    }
  }

  private decodeJwtToken(token: string): any {
    try {
      // Split the token to get the payload part (middle part)
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid token format');
      }
      
      // Decode the payload (second part)
      const payload = parts[1];
      // Add padding if needed
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      
      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('Error decoding JWT token:', error);
      return {};
    }
  }

  /**
   * Check if the user can view a specific menu item
   */
  canView(menuUrl: string): boolean {
    const resolvedUrl = this.urlAliases[menuUrl] || menuUrl;
    const permission = this.permissions.find(p => p.menuUrl === menuUrl || p.menuUrl === resolvedUrl);
    return permission ? permission.canView : false;
  }

  /**
   * Check if the user can create items for a specific menu
   */
  canCreate(menuUrl: string): boolean {
    const resolvedUrl = this.urlAliases[menuUrl] || menuUrl;
    const permission = this.permissions.find(p => p.menuUrl === menuUrl || p.menuUrl === resolvedUrl);
    return permission ? permission.canCreate : false;
  }

  /**
   * Check if the user can edit items for a specific menu
   */
  canEdit(menuUrl: string): boolean {
    const resolvedUrl = this.urlAliases[menuUrl] || menuUrl;
    const permission = this.permissions.find(p => p.menuUrl === menuUrl || p.menuUrl === resolvedUrl);
    return permission ? permission.canEdit : false;
  }

  /**
   * Check if the user can delete items for a specific menu
   */
  canDelete(menuUrl: string): boolean {
    const resolvedUrl = this.urlAliases[menuUrl] || menuUrl;
    const permission = this.permissions.find(p => p.menuUrl === menuUrl || p.menuUrl === resolvedUrl);
    return permission ? permission.canDelete : false;
  }

  /**
   * Get all available menu items the user can view
   */
  getAvailableMenus(): MenuItemPermission[] {
    return this.permissions.filter(permission => permission.canView);
  }

  /**
   * Check if the user has a specific role
   */
  hasRole(requiredRole: string): boolean {
    const token = this.tokenStorage.getToken();
    if (token) {
      try {
        const decodedToken = this.decodeJwtToken(token);
        return decodedToken.roleName === requiredRole;
      } catch (error) {
        console.error('Error decoding token:', error);
        return false;
      }
    }
    return false;
  }

  /**
   * Get the user's role name
   */
  getUserRole(): string {
    const token = this.tokenStorage.getToken();
    if (token) {
      try {
        const decodedToken = this.decodeJwtToken(token);
        return decodedToken.roleName || '';
      } catch (error) {
        console.error('Error decoding token:', error);
        return '';
      }
    }
    return '';
  }

  /**
   * Get the user's role ID
   */
  getUserRoleId(): number {
    const token = this.tokenStorage.getToken();
    if (token) {
      try {
        const decodedToken = this.decodeJwtToken(token);
        return decodedToken.roleId || 0;
      } catch (error) {
        console.error('Error decoding token:', error);
        return 0;
      }
    }
    return 0;
  }

  /**
   * Get the user's ID
   */
  getUserId(): number {
    const token = this.tokenStorage.getToken();
    if (token) {
      try {
        const decodedToken = this.decodeJwtToken(token);
        return decodedToken.userId || 0;
      } catch (error) {
        console.error('Error decoding token:', error);
        return 0;
      }
    }
    return 0;
  }

  /**
   * Refresh permissions when token is updated
   */
  refreshPermissions(): void {
    this.loadPermissions();
  }
}