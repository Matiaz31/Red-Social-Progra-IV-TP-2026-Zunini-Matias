import { Component, OnInit, signal, inject } from '@angular/core';
import { Router, RouterOutlet, RouterLink } from '@angular/router';
import { AuthService } from './core/service/auth.service';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit {
  protected readonly title = signal('frontend');
  protected readonly isLoading = signal(true);

  protected readonly authService = inject(AuthService);
  private router = inject(Router);

  ngOnInit(): void {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      this.isLoading.set(false);
      return;
    }

    this.authService.authorize().subscribe({
      next: (response) => {
        if (response.valid) {
          this.authService.saveSession({
            message: '',
            user: response.user,
          });

          const currentUrl = this.router.url;

          if (currentUrl === '/' || currentUrl === '/login') {
            this.router.navigate(['/publications']);
          }
        } else {
          this.authService.logout();
        }

        this.isLoading.set(false);
      },
      error: () => {
        this.authService.logout();
        this.isLoading.set(false);
      },
    });
  }
}