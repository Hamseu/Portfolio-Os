import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Workspace } from './state';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly workspace = inject(Workspace);
  readonly langs = ['en', 'ru', 'kz'] as const;
  readonly pages = [
    { key: 'home', path: '/', icon: '⌂' },
    { key: 'about', path: '/about', icon: '◇' },
    { key: 'education', path: '/education', icon: '▤' },
    { key: 'projects', path: '/projects', icon: '▦' },
  ] as const;
  constructor() {
    inject(Router).events.subscribe((event) => {
      // Move keyboard focus into the newly displayed page after navigation.
      if (event instanceof NavigationEnd) document.querySelector<HTMLElement>('main')?.focus();
    });
  }
}
