import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private isProduction = environment.production;

  log(message: string, data?: any): void {
    if (!this.isProduction) {
      console.log(message, data);
    }
  }

  error(message: string, error?: any): void {
    if (!this.isProduction) {
      console.error(message, error);
    }
  }

  warn(message: string, data?: any): void {
    if (!this.isProduction) {
      console.warn(message, data);
    }
  }

  info(message: string, data?: any): void {
    if (!this.isProduction) {
      console.info(message, data);
    }
  }
}