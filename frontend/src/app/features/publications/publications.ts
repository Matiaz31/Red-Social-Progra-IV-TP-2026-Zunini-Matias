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

  sortBy: 'date' | 'likes' | 'saves' | 'shares' = 'date';
  offset = 0;
  limit = 10;
  total = 0;

  successMessage = '';
  showCreateModal = false;
  creatingPost = false;
  selectedImage: File | null = null;
  createError = '';
  imageError = '';

  constructor(
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private postsService: PostsService,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    const savedSort = sessionStorage.getItem('publicationsSortBy');
    if (savedSort === 'date' || savedSort === 'likes' || savedSort === 'saves' || savedSort === 'shares') {
      this.sortBy = savedSort;
    }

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

  openCreateModal(): void {
    this.showCreateModal = true;
    this.createError = '';
    this.imageError = '';
    this.selectedImage = null;
  }

  closeCreateModal(): void {
    if (this.creatingPost) return;
    this.showCreateModal = false;
    this.createError = '';
    this.imageError = '';
    this.selectedImage = null;
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.imageError = '';
    this.selectedImage = null;

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.imageError = 'El archivo seleccionado debe ser una imagen.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.imageError = 'La imagen no puede superar los 5 MB.';
      input.value = '';
      return;
    }

    this.selectedImage = file;
  }

  createPost(title: string, message: string): void {
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanTitle || !cleanMessage || this.creatingPost) return;
    if (this.imageError) return;

    this.creatingPost = true;
    this.createError = '';

    this.postsService.createPost(cleanTitle, cleanMessage, this.selectedImage ?? undefined)
      .subscribe({
        next: () => {
          this.creatingPost = false;
          this.showCreateModal = false;
          this.selectedImage = null;
          this.successMessage = 'Publicación creada correctamente.';
          this.loadPosts(true);
          setTimeout(() => {
            this.successMessage = '';
            this.cdr.detectChanges();
          }, 3000);
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error al crear la publicación:', error);
          this.creatingPost = false;
          this.createError = error?.error?.message || 'No se pudo crear la publicación. Intentá nuevamente.';
          this.cdr.detectChanges();
        },
      });
  }

  changeSort(sortBy: 'date' | 'likes' | 'saves' | 'shares'): void {
    if (this.sortBy === sortBy) return;
    this.sortBy = sortBy;
    sessionStorage.setItem('publicationsSortBy', sortBy);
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