import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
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
  errorMessage = '';

  sortBy: 'date' | 'likes' = 'date';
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

    this.loadPosts();

    this.sidebarTimeout = setTimeout(() => {
      this.isSidebarExpanded = false;
      this.allowHover = true;
      this.cdr.detectChanges();
    }, 1000);
  }

  loadPosts(): void {
    this.loading = true;
    this.errorMessage = '';

    this.postsService
      .getPosts(this.sortBy, this.offset, this.limit)
      .subscribe({
        next: (response) => {
        this.posts = response.posts;
        this.total = response.total;
        this.loading = false;
        this.cdr.detectChanges();
      },
        error: (error) => {
          console.error('Error al cargar publicaciones:', error);
          this.errorMessage =
            'No se pudieron cargar las publicaciones. Intentá nuevamente.';
          this.loading = false;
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

    if (!cleanTitle || !cleanMessage || this.creatingPost || this.imageError) return;

    this.creatingPost = true;
    this.createError = '';

    this.postsService.createPost(cleanTitle, cleanMessage, this.selectedImage ?? undefined)
      .subscribe({
        next: () => {
          this.creatingPost = false;
          this.showCreateModal = false;
          this.selectedImage = null;
          this.offset = 0;
          this.successMessage = 'Publicación creada correctamente.';
          this.loadPosts();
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
    this.total--;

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

  previousPage(): void {
    if (this.offset === 0) return;

    this.offset = Math.max(0, this.offset - this.limit);
    this.loadPosts();
  }

  nextPage(): void {
    if (this.offset + this.limit >= this.total) return;

    this.offset += this.limit;
    this.loadPosts();
  }

  get totalPages(): number {
    return Math.ceil(this.total / this.limit);
  }
}