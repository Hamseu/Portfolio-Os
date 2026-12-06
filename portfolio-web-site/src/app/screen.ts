import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Workspace, Page, PageId } from './state';
import { Login } from './login';
@Component({
  imports: [Login],
  standalone: true,
  templateUrl: './screen.html',
  styleUrl: './screen.css',
})
export class Screen {
  readonly workspace = inject(Workspace);
  readonly id = inject(ActivatedRoute).snapshot.data['id'] as PageId;
  readonly page = signal<Page | null>(null);
  readonly photo = signal('');
  readonly failed = signal(false);
  readonly photoFailed = signal(false);
  private readonly attempt = signal(0);
  retry() {
    this.attempt.update((n) => n + 1);
  }
  constructor() {
    // Cancel stale content requests when the language, route or session changes.
    effect((onCleanup) => {
      const lang = this.workspace.language();
      this.attempt(); // Re-run this request when the visitor chooses Retry.
      this.page.set(null);
      this.failed.set(false);
      if (!this.workspace.signedIn()) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      const load = async () => {
        const res = await this.workspace.request(
          'content&page=' + this.id + '&lang=' + lang,
          controller.signal,
        );
        const data: Page = await res.json();
        if (controller.signal.aborted) return;
        this.page.set(data);
      };
      void load().catch(() => {
        if (!controller.signal.aborted) this.failed.set(true);
      });
    });
    // The photo is independent of the selected language. Its alt text comes from the page.
    effect((onCleanup) => {
      this.attempt(); // Re-run this request when the visitor chooses Retry.
      this.photo.set('');
      this.photoFailed.set(false);
      if (!this.workspace.signedIn() || this.id === 'home') return;
      const controller = new AbortController();
      let url = '';
      onCleanup(() => {
        controller.abort();
        // Release the protected image when its screen or session is gone.
        if (url) URL.revokeObjectURL(url);
      });
      const loadPhoto = async () => {
        const image = await this.workspace.request('media&id=' + this.id, controller.signal);
        const blob = await image.blob();
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        this.photo.set(url);
      };
      void loadPhoto().catch(() => {
        if (!controller.signal.aborted) this.photoFailed.set(true);
      });
    });
  }
}
