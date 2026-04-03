import { Directive, Input, TemplateRef, ViewContainerRef, OnInit } from '@angular/core';
import { PermissionService } from './permission.service';

/**
 * Structural directive to show/hide elements based on permissions
 * Usage: <div *permission="'canView'; for: '/projects'">Content</div>
 */
@Directive({
  selector: '[permission]'
})
export class PermissionDirective implements OnInit {
  private permissionType: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' = 'canView';
  private menuUrl: string = '';

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
    private permissionService: PermissionService
  ) {}

  @Input()
  set permission(permission: 'canView' | 'canCreate' | 'canEdit' | 'canDelete') {
    this.permissionType = permission;
  }

  @Input()
  set for(menuUrl: string) {
    this.menuUrl = menuUrl;
  }

  ngOnInit() {
    let hasPermission = false;

    switch (this.permissionType) {
      case 'canView':
        hasPermission = this.permissionService.canView(this.menuUrl);
        break;
      case 'canCreate':
        hasPermission = this.permissionService.canCreate(this.menuUrl);
        break;
      case 'canEdit':
        hasPermission = this.permissionService.canEdit(this.menuUrl);
        break;
      case 'canDelete':
        hasPermission = this.permissionService.canDelete(this.menuUrl);
        break;
    }

    if (hasPermission) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    } else {
      this.viewContainer.clear();
    }
  }
}