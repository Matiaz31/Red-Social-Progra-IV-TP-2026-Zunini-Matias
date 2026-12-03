import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  ChangeDetectorRef,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Post, PostsService } from '../../../core/service/posts';
import { AuthService } from '../../../core/service/auth.service';

interface ShareUser {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  profileImage?: string;
}

@Component({
  selector: 'app-post-card',
  imports: [DatePipe, RouterLink, FormsModule],
  templateUrl: './post-card.html',
  styleUrl: './post-card.scss',
})
export class PostCard implements OnInit {
  @Input({ required: true }) post!: Post;
  @Output() deleted = new EventEmitter<string>();

  loadingDelete = false;
  loadingLike = false;
  loadingSave = false;
  loadingShareUsers = false;
  sharingPost = false;
  showActions = false;
  showShareModal = false;
  shareUsers: ShareUser[] = [];
  selectedRecipientId = '';
  shareError = '';
  shareSuccess = '';
  saveMessage = '';

  constructor(
    private postsService: PostsService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  hasLiked = false;

  get isOwner(): boolean {
    const currentUser = this.authService.getCurrentUser();
    return currentUser?.id === this.post.userId;
  }

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();
    this.hasLiked = currentUser ? this.post.likes.includes(currentUser.id) : false;
  }

  toggleLike(): void {
    if (this.loadingLike) return;
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return;

    const wasLiked = this.hasLiked;
    this.loadingLike = true;
    const request = wasLiked
      ? this.postsService.unlikePost(this.post._id)
      : this.postsService.likePost(this.post._id);

    request.pipe(
      finalize(() => {
        this.loadingLike = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.hasLiked = !wasLiked;
        this.post = {
          ...this.post,
          likes: this.hasLiked
            ? [...this.post.likes, currentUser.id]
            : this.post.likes.filter((id) => id !== currentUser.id),
          likesCount: this.hasLiked
            ? this.post.likesCount + 1
            : this.post.likesCount - 1,
        };
        this.cdr.detectChanges();
      },
      error: (error) => console.error('Error al actualizar el like:', error),
    });
  }

  toggleSave(): void {
    if (this.loadingSave) return;
    this.loadingSave = true;
    this.saveMessage = '';
    const wasSaved = !!this.post.isSaved;
    const request = wasSaved
      ? this.postsService.unsavePost(this.post._id)
      : this.postsService.savePost(this.post._id);

    request.pipe(
      finalize(() => {
        this.loadingSave = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.post = {
          ...this.post,
          isSaved: !wasSaved,
          savesCount: Math.max(0, (this.post.savesCount ?? 0) + (wasSaved ? -1 : 1)),
        };
        this.saveMessage = wasSaved
          ? 'Publicación quitada de guardados.'
          : 'Publicación guardada correctamente.';
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al actualizar guardados:', error);
        this.saveMessage = 'No se pudo actualizar la publicación guardada.';
        this.cdr.detectChanges();
      },
    });
  }

  openShareModal(): void {
    this.showActions = false;
    this.showShareModal = true;
    this.shareError = '';
    this.shareSuccess = '';
    this.selectedRecipientId = '';
    this.loadingShareUsers = true;

    this.postsService.getShareOptions().pipe(
      finalize(() => {
        this.loadingShareUsers = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: (users) => {
        this.shareUsers = users;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al cargar usuarios para compartir:', error);
        this.shareError = 'No se pudieron cargar los usuarios. Cerrá e intentá nuevamente.';
        this.cdr.detectChanges();
      },
    });
  }

  closeShareModal(): void {
    if (this.sharingPost) return;
    this.showShareModal = false;
    this.shareError = '';
  }

  sharePost(): void {
    if (!this.selectedRecipientId || this.sharingPost) {
      this.shareError = 'Seleccioná un usuario para compartir la publicación.';
      return;
    }

    this.sharingPost = true;
    this.shareError = '';
    this.shareSuccess = '';

    this.postsService.sharePost(this.post._id, this.selectedRecipientId).pipe(
      finalize(() => {
        this.sharingPost = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.showShareModal = false;
        this.selectedRecipientId = '';
        this.shareSuccess = '';
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al compartir la publicación:', error);
        this.shareError = error?.error?.message || 'No se pudo compartir la publicación. Intentá nuevamente.';
        this.cdr.detectChanges();
      },
    });
  }

  showDeleteModal = false;
  deleteMessage = '';
  deleteMessageType: 'success' | 'error' | '' = '';

  openDeleteModal(): void {
    this.showActions = false;
    this.showDeleteModal = true;
    this.deleteMessage = '';
    this.deleteMessageType = '';
  }

  closeDeleteModal(): void {
    if (this.loadingDelete) return;
    this.showDeleteModal = false;
  }

  deletePost(): void {
    if (!this.isOwner || this.loadingDelete) return;
    this.loadingDelete = true;
    this.deleteMessage = '';
    this.deleteMessageType = '';

    this.postsService.deletePost(this.post._id).pipe(
      finalize(() => {
        this.loadingDelete = false;
        this.cdr.detectChanges();
      }),
    ).subscribe({
      next: () => {
        this.showDeleteModal = false;
        this.deleted.emit(this.post._id);
      },
      error: (error) => {
        console.error('Error al eliminar la publicación:', error);
        this.deleteMessage = 'No se pudo eliminar la publicación. Intentá nuevamente.';
        this.deleteMessageType = 'error';
        this.showDeleteModal = false;
      },
    });
  }
}