import { Project } from './projects.service';

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
  errorType?: 'missing_id' | 'invalid_id' | 'invalid_type' | 'form_invalid';
}

export class ProjectValidators {

  /**
   * Validates if a project can be edited
   */
  static canEditProject(project: Project): ValidationResult {
    if (!project) {
      return {
        isValid: false,
        errorMessage: 'No project provided',
        errorType: 'missing_id'
      };
    }

    if (!project.projectId) {
      return {
        isValid: false,
        errorMessage: `Cannot edit project "${project.name}": Missing project ID. Please refresh the page and try again.`,
        errorType: 'missing_id'
      };
    }

    const idValidation = this.validateProjectId(project.projectId);
    if (!idValidation.isValid) {
      return {
        isValid: false,
        errorMessage: `Cannot edit project "${project.name}": ${idValidation.errorMessage}`,
        errorType: idValidation.errorType
      };
    }

    return { isValid: true };
  }

  /**
   * Validates if a project can be deleted
   */
  static canDeleteProject(project: Project): ValidationResult {
    if (!project) {
      return {
        isValid: false,
        errorMessage: 'No project provided',
        errorType: 'missing_id'
      };
    }

    if (!project.projectId) {
      return {
        isValid: false,
        errorMessage: `Cannot delete project "${project.name}": Missing project ID. Please refresh the page and try again.`,
        errorType: 'missing_id'
      };
    }

    const idValidation = this.validateProjectId(project.projectId);
    if (!idValidation.isValid) {
      return {
        isValid: false,
        errorMessage: `Cannot delete project "${project.name}": ${idValidation.errorMessage}`,
        errorType: idValidation.errorType
      };
    }

    return { isValid: true };
  }

  /**
   * Validates ProjectId format and converts to number
   */
  static validateAndParseProjectId(projectId: any): { isValid: boolean; projectId?: number; errorMessage?: string } {
    if (!projectId) {
      return {
        isValid: false,
        errorMessage: 'ProjectId is missing or empty'
      };
    }

    let parsedId: number;

    if (typeof projectId === 'string') {
      parsedId = parseInt(projectId, 10);
      if (isNaN(parsedId)) {
        return {
          isValid: false,
          errorMessage: `ProjectId "${projectId}" is not a valid number`
        };
      }
    } else if (typeof projectId === 'number') {
      parsedId = projectId;
    } else {
      return {
        isValid: false,
        errorMessage: `ProjectId has invalid type: ${typeof projectId}`
      };
    }

    if (parsedId <= 0) {
      return {
        isValid: false,
        errorMessage: 'ProjectId must be a positive number'
      };
    }

    return {
      isValid: true,
      projectId: parsedId
    };
  }

  /**
   * Validates ProjectId (private helper)
   */
  private static validateProjectId(projectId: any): ValidationResult {
    const result = this.validateAndParseProjectId(projectId);
    return {
      isValid: result.isValid,
      errorMessage: result.errorMessage,
      errorType: result.isValid ? undefined : 'invalid_id'
    };
  }

  /**
   * Validates form data for project creation/update
   */
  static validateProjectForm(formValue: any): ValidationResult {
    if (!formValue) {
      return {
        isValid: false,
        errorMessage: 'Form data is missing',
        errorType: 'form_invalid'
      };
    }

    if (!formValue.name || typeof formValue.name !== 'string' || formValue.name.trim().length === 0) {
      return {
        isValid: false,
        errorMessage: 'Project name is required',
        errorType: 'form_invalid'
      };
    }

    if (formValue.name.trim().length < 2) {
      return {
        isValid: false,
        errorMessage: 'Project name must be at least 2 characters long',
        errorType: 'form_invalid'
      };
    }

    return { isValid: true };
  }
}