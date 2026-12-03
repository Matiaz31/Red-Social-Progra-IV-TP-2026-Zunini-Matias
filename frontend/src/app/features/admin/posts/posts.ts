
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../../core/service/auth.service';
import { PostsService, Post } from '../../../core/service/posts';

@Component({
  selector: 'app-admin-posts',
  imports: [RouterLink, DatePipe],
  templateUrl: './posts.html',
  styleUrl: './posts.scss',
})
export class AdminPosts implements OnInit {
  posts: Post[] = [];
  loading = true;
  isDeleting = false;
  errorMessage = '';
  successMessage = '';
  pendingPost: Post | null = null;

  offset = 0;
  readonly limit = 10;
  total = 0;

  constructor(
    private postsService: PostsService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();

    if (currentUser?.role !== 'administrador') {
      this.router.navigate(['/publications']);
      return;
    }

    this.loadPosts();
  }

  loadPosts(): void {
    this.loading = true;
    this.errorMessage = '';

    this.postsService.getPosts('date', this.offset, this.limit).subscribe({
      next: (response) => {
        this.posts = response.posts;
        this.total = response.total;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'No se pudieron cargar las publicaciones.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  requestDelete(post: Post): void {
    this.pendingPost = post;
  }

  cancelDelete(): void {
    if (this.isDeleting) return;
    this.pendingPost = null;
  }

  confirmDelete(): void {
    if (!this.pendingPost || this.isDeleting) return;

    const postId = this.pendingPost._id;
    this.isDeleting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.postsService.deletePost(postId).subscribe({
      next: () => {
        this.pendingPost = null;
        this.isDeleting = false;
        this.successMessage = 'La publicación fue eliminada correctamente.';

        if (this.posts.length === 1 && this.offset > 0) {
          this.offset = Math.max(0, this.offset - this.limit);
        }

        this.loadPosts();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.isDeleting = false;
        this.pendingPost = null;
        this.errorMessage =
          error.error?.message || 'No se pudo eliminar la publicación.';
        this.cdr.detectChanges();
      },
    });
  }

  previousPage(): void {
    if (this.offset === 0 || this.loading) return;

    this.offset = Math.max(0, this.offset - this.limit);
    this.loadPosts();
  }

  nextPage(): void {
    if (this.offset + this.limit >= this.total || this.loading) return;

    this.offset += this.limit;
    this.loadPosts();
  }

  get totalPages(): number {
    return Math.ceil(this.total / this.limit);
  }

  get currentPage(): number {
    return Math.floor(this.offset / this.limit) + 1;
  }
}
