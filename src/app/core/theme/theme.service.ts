import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type Theme = 'light' | 'dark';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly themeSubject = new BehaviorSubject<Theme>('light');
  public readonly theme$ = this.themeSubject.asObservable();
  
  constructor() {
    // Initialize theme from localStorage or system preference
    this.initializeTheme();
    
    // Subscribe to theme changes
    this.theme$.subscribe(theme => {
      this.applyTheme(theme);
    });
  }

  get currentTheme(): Theme {
    return this.themeSubject.value;
  }

  toggleTheme(): void {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.themeSubject.next(newTheme);
    this.saveThemePreference(newTheme);
  }

  setTheme(theme: Theme): void {
    this.themeSubject.next(theme);
    this.saveThemePreference(theme);
  }

  private initializeTheme(): void {
    // Check localStorage first
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    if (savedTheme) {
      this.themeSubject.next(savedTheme);
      return;
    }

    // Check system preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.themeSubject.next(prefersDark ? 'dark' : 'light');
  }

  private saveThemePreference(theme: Theme): void {
    localStorage.setItem('theme', theme);
  }

  private applyTheme(theme: Theme): void {
    const htmlElement = document.documentElement;
    
    if (theme === 'dark') {
      htmlElement.setAttribute('data-theme', 'dark');
      htmlElement.classList.add('dark-mode');
      htmlElement.classList.remove('light-mode');
    } else {
      htmlElement.setAttribute('data-theme', 'light');
      htmlElement.classList.add('light-mode');
      htmlElement.classList.remove('dark-mode');
    }
  }
}