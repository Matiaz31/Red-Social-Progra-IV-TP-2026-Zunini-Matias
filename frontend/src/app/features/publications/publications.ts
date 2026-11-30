import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  HostListener,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService, AuthUser } from '../../core/service/auth.service';
import { PostsService, Post } from '../../core/service/posts';
import { PostCard } from './post-card/post-card';

@Component({
  selector: 'app-publications',
  imports: [RouterLink, PostCard],
  templateUrl: './publications.html',
  styleUrl: './publications.scss',
})
export class Publications implements OnInit, OnDestroy {
  isSidebarExpanded = true;
  private allowHover = false;
  private sidebarTimeout?: ReturnType<typeof setTimeout>;

  currentUser: AuthUser | null = null;
  posts: Post[] = [];

  loading = false;
  loadingMore = false;
  hasMore = true;
  errorMessage = '';
  loadMoreError = '';

  sortBy: 'date' | 'likes' = 'date';
  offset = 0;
  limit = 10;
  total = 0;

  successMessage = '';

  constructor(
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private postsService: PostsService,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.loadPosts(true);

    this.sidebarTimeout = setTimeout(() => {
      this.isSidebarExpanded = false;
      this.allowHover = true;
      this.cdr.detectChanges();
    }, 1000);
  }

  loadPosts(reset = false): void {
    if (this.loading || this.loadingMore || (!reset && !this.hasMore)) {
      return;
    }

    if (reset) {
      this.posts = [];
      this.offset = 0;
      this.total = 0;
      this.hasMore = true;
      this.errorMessage = '';
      this.loadMoreError = '';
      this.loading = true;
    } else {
      this.loadingMore = true;
      this.loadMoreError = '';
    }

    const requestOffset = this.offset;

    this.postsService
      .getPosts(this.sortBy, requestOffset, this.limit)
      .subscribe({
        next: (response) => {
          this.posts = reset
            ? response.posts
            : [...this.posts, ...response.posts];
          this.total = response.total;
          this.offset = this.posts.length;
          this.hasMore = this.posts.length < this.total;
          this.loading = false;
          this.loadingMore = false;
          this.cdr.detectChanges();

          // Si la primera tanda no ocupa toda la pantalla, seguimos cargando
          // hasta que haya contenido suficiente para poder hacer scroll.
          setTimeout(() => this.loadMoreIfNeeded(), 0);
        },
        error: (error) => {
          console.error('Error al cargar publicaciones:', error);
          if (reset) {
            this.errorMessage =
              'No se pudieron cargar las publicaciones. Intentá nuevamente.';
          } else {
            this.loadMoreError =
              'No se pudieron cargar más publicaciones. Intentá nuevamente.';
          }
          this.loading = false;
          this.loadingMore = false;
          this.cdr.detectChanges();
        },
      });
  }

  changeSort(sortBy: 'date' | 'likes'): void {
    if (this.sortBy === sortBy) return;
    this.sortBy = sortBy;
    this.loadPosts(true);
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.loadMoreIfNeeded();
  }

  private loadMoreIfNeeded(): void {
    if (this.loading || this.loadingMore || !this.hasMore) return;

    const scrollPosition = window.innerHeight + window.scrollY;
    const pageHeight = document.documentElement.scrollHeight;

    if (pageHeight - scrollPosition < 350) {
      this.loadPosts();
    }
  }

  onSidebarMouseEnter(): void {
    if (this.allowHover) {
      this.isSidebarExpanded = true;
    }
  }

  onSidebarMouseLeave(): void {
    if (this.allowHover) {
      this.isSidebarExpanded = false;
    }
  }

  onPostDeleted(postId: string): void {
    this.posts = this.posts.filter((post) => post._id !== postId);
    this.total = Math.max(0, this.total - 1);
    this.offset = this.posts.length;
    this.hasMore = this.posts.length < this.total;

    this.successMessage = 'Publicación eliminada correctamente.';

    setTimeout(() => {
      this.successMessage = '';
      this.cdr.detectChanges();
    }, 3000);

    this.cdr.detectChanges();
  }

  logout(): void {
    this.authService.logout();
  }

  ngOnDestroy(): void {
    if (this.sidebarTimeout) {
      clearTimeout(this.sidebarTimeout);
    }
  }
}