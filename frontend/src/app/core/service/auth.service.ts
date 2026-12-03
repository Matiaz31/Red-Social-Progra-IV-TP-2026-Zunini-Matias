import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
  birthDate: string;
  description?: string;
}

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  birthDate: string;
  description?: string;
  profileImage?: string;
  role: string;
}

export interface AuthResponse {
  message: string;
  accessToken?: string;
  user?: AuthUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  readonly showRefreshModal = signal(false);
  private sessionTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  register(
    data: RegisterData,
    profileImage?: File
  ): Observable<AuthResponse> {
    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value);
      }
    });

    if (profileImage) {
      formData.append('profileImage', profileImage);
    }

    return this.http.post<AuthResponse>(
      `${this.apiUrl}/register`,
      formData
    );
  }

  login(identifier: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/login`,
      { identifier, password }
    );
  }

  saveSession(response: AuthResponse): void {
    if (response.accessToken) {
      localStorage.setItem('accessToken', response.accessToken);
    }

    if (response.user) {
      localStorage.setItem('currentUser', JSON.stringify(response.user));
    }

    if (response.accessToken || response.user) {
      this.startSessionTimer();
    }
  }

  private startSessionTimer(): void {
    if (this.sessionTimer) {
      clearTimeout(this.sessionTimer);
    }

    const token = localStorage.getItem('accessToken');

    if (!token) {
      return;
    }

    try {
      const payloadPart = token.split('.')[1];
      const normalizedPayload = payloadPart
        .replace(/-/g, '+')
        .replace(/_/g, '/');
      const decodedPayload = atob(
        normalizedPayload.padEnd(
          Math.ceil(normalizedPayload.length / 4) * 4,
          '='
        )
      );
      const payload = JSON.parse(decodedPayload) as { exp?: number };

      if (typeof payload.exp !== 'number') {
        this.showRefreshModal.set(true);
        return;
      }

      const warningTime = payload.exp * 1000 - 5 * 60 * 1000;
      const delay = Math.max(0, warningTime - Date.now());

      this.sessionTimer = setTimeout(() => {
        this.showRefreshModal.set(true);
      }, delay);
    } catch {
      this.showRefreshModal.set(true);
    }
  }

  renewSession(): void {
    this.refresh().subscribe({
      next: (response) => {
        this.showRefreshModal.set(false);
        this.saveSession(response);
      },
      error: () => {
        this.logout();
      },
    });
  }

  dismissRefreshModal(): void {
    this.showRefreshModal.set(false);
  }

  getCurrentUser(): AuthUser | null {
    const user = localStorage.getItem('currentUser');

    return user ? JSON.parse(user) as AuthUser : null;
  }

  authorize(): Observable<{ valid: boolean; user: AuthUser }> {
    const token = localStorage.getItem('accessToken');

    return this.http.post<{ valid: boolean; user: AuthUser }>(
      `${this.apiUrl}/autorizar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  refresh(): Observable<AuthResponse> {
    const token = localStorage.getItem('accessToken');

    return this.http.post<AuthResponse>(
      `${this.apiUrl}/refrescar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  logout(): void {
    if (this.sessionTimer) {
      clearTimeout(this.sessionTimer);
    }

    this.showRefreshModal.set(false);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }
}
