import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Publications } from './features/publications/publications';
import { Profile } from './features/profiles/profile';
import { Users } from './features/admin/users/users';
import { AdminDashboard } from './features/admin/admin-dashboard/admin-dashboard';
import { AdminPosts } from './features/admin/posts/posts';
import { AdminStats } from './features/admin/admin-stats/admin-stats';

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'register',
    component: Register,
  },
  {
    path: 'publications',
    component: Publications,
  },
  {
    path: 'profile/:id',
    component: Profile,
  },
  {
    path: 'profile',
    component: Profile,
  },
  {
    path: 'admin',
    component: AdminDashboard,
  },
  {
    path: 'admin/users',
    component: Users,
  },
  {
    path: 'admin/posts',
    component: AdminPosts,
  },
  {
    path: 'admin/stats',
    component: AdminStats,
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
