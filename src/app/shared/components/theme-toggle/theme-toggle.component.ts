import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button 
      class="theme-toggle-btn"
      (click)="toggleTheme()"
      [attr.aria-label]="currentTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'"
      title="{{ currentTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode' }}">
      <svg 
        class="theme-icon" 
        [class.light]="currentTheme === 'light'" 
        [class.dark]="currentTheme === 'dark'"
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        stroke-width="2" 
        stroke-linecap="round" 
        stroke-linejoin="round">
        <!-- Sun icon -->
        <circle 
          class="sun-circle" 
          cx="12" 
          cy="12" 
          r="5">
        </circle>
        <line class="sun-ray" x1="12" y1="1" x2="12" y2="3"></line>
        <line class="sun-ray" x1="12" y1="21" x2="12" y2="23"></line>
        <line class="sun-ray" x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line class="sun-ray" x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line class="sun-ray" x1="1" y1="12" x2="3" y2="12"></line>
        <line class="sun-ray" x1="21" y1="12" x2="23" y2="12"></line>
        <line class="sun-ray" x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line class="sun-ray" x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
    </button>
  `,
  styles: [`
    .theme-toggle-btn {
      background: var(--neutral-200);
      border: 1px solid var(--neutral-300);
      border-radius: var(--border-radius-full);
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all var(--transition-normal);
      position: relative;
      overflow: hidden;
    }

    .theme-toggle-btn:hover {
      background: var(--neutral-300);
      transform: scale(1.05);
      box-shadow: var(--shadow-sm);
    }

    .theme-toggle-btn:focus {
      outline: 2px solid var(--primary-500);
      outline-offset: 2px;
    }

    .theme-icon {
      width: 20px;
      height: 20px;
      transition: all var(--transition-normal);
      color: var(--text-primary);
    }

    .theme-icon.light {
      transform: rotate(0deg);
    }

    .theme-icon.dark {
      transform: rotate(180deg);
    }

    .sun-circle {
      transition: all var(--transition-normal);
    }

    .sun-ray {
      transition: all var(--transition-normal);
    }

    /* Dark mode adjustments */
    :host-context(.dark-mode) .theme-toggle-btn {
      background: var(--neutral-700);
      border-color: var(--neutral-600);
    }

    :host-context(.dark-mode) .theme-toggle-btn:hover {
      background: var(--neutral-600);
    }

    :host-context(.dark-mode) .theme-icon {
      color: var(--text-primary);
    }
  `]
})
export class ThemeToggleComponent {
  currentTheme: 'light' | 'dark' = 'light';

  constructor() {
    // Initialize theme from localStorage or system preference
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      this.currentTheme = savedTheme;
    } else {
      // Check system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.currentTheme = prefersDark ? 'dark' : 'light';
    }
    // Apply initial theme
    this.applyTheme(this.currentTheme);
  }

  toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.applyTheme(this.currentTheme);
    localStorage.setItem('theme', this.currentTheme);
  }

  private applyTheme(theme: 'light' | 'dark'): void {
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