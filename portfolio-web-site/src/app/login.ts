import { Component, inject, signal } from '@angular/core';
import { Workspace } from './state';
@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  readonly workspace = inject(Workspace);
  readonly waiting = signal(false);
  readonly error = signal<'bad' | 'limit' | 'unavailable' | null>(null);
  async submit(event: Event, name: string, password: HTMLInputElement) {
    event.preventDefault();
    if (this.waiting()) return;
    if (!name.trim() || !password.value) {
      this.error.set('bad');
      return;
    }
    this.waiting.set(true);
    this.error.set(null);
    try {
      const status = await this.workspace.login(name, password.value);
      // Use the same message for an unknown account and a wrong password.
      switch (status) {
        case 200:
          break;
        case 400:
        case 401:
          this.error.set('bad');
          break;
        case 429:
          this.error.set('limit');
          break;
        default:
          this.error.set('unavailable');
      }
    } catch {
      this.error.set('unavailable');
    } finally {
      // Don't leave credentials in the field after a completed attempt.
      password.value = '';
      this.waiting.set(false);
    }
  }
}
