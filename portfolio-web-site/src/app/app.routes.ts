import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Workspace } from './state';
import { Screen } from './screen';
const guard: CanActivateFn = () =>
  inject(Workspace).signedIn() || inject(Router).createUrlTree(['/']);
export const routes: Routes = [
  { path: '', component: Screen, data: { id: 'home' } },
  ...['about', 'education', 'projects'].map((path) => ({
    path,
    component: Screen,
    canActivate: [guard],
    data: { id: path },
  })),
  { path: '**', redirectTo: '' },
];
