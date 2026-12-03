import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService, AuthUser } from '../../../core/service/auth.service';
import { Post, PostsService } from '../../../core/service/posts';
import { Observable } from 'rxjs';
import { PostCard } from '../post-card/post-card';

interface CollectionPost {
  savedAt?: string;
  sharedAt?: string;
  sharedBy?: { _id: string; username: string; profileImage?: string };
  post: Post;
}

@Component({
  selector: 'app-post-collections',
  imports: [DatePipe, RouterLink, PostCard],
  templateUrl: './post-collections.html',
  styleUrl: './post-collections.scss',
})
export class PostCollections implements OnInit {
  currentUser: AuthUser | null = null;
  isSidebarExpanded = true;
  isShared = false;
  loading = true;
  errorMessage = '';
  items: CollectionPost[] = [];

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private postsService: PostsService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.route.data.subscribe((data) => {
      this.isShared = data['collection'] === 'shared';
      this.loadPosts();
    });
  }

  private normalizePost(raw: any): Post {
    const author = raw.userId && typeof raw.userId === 'object' ? raw.userId : null;
    return {
      ...raw,
      userId: author?._id ?? raw.userId,
      authorUsername: raw.authorUsername ?? author?.username ?? 'usuario',
      authorProfileImage: raw.authorProfileImage ?? author?.profileImage ?? '',
      likes: raw.likes ?? [],
      likesCount: raw.likesCount ?? raw.likes?.length ?? 0,
      comments: raw.comments ?? [],
      isSaved: this.isShared ? (raw.isSaved ?? false) : true,
    } as Post;
  }

  loadPosts(): void {
    this.loading = true;
    this.errorMessage = '';
    const request: Observable<CollectionPost[]> = this.isShared
      ? this.postsService.getSharedPosts()
      : this.postsService.getSavedPosts();

    request.subscribe({
      next: (items: any[]) => {
        this.items = items.map((item) => ({
          ...item,
          post: this.normalizePost(item.post),
        })).filter((item) => !!item.post);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Error al cargar publicaciones de la colección:', error);
        this.errorMessage = 'No se pudieron cargar las publicaciones. Intentá nuevamente.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onPostDeleted(postId: string): void {
    this.items = this.items.filter((item) => item.post._id !== postId);
    this.cdr.detectChanges();
  }

  logout(): void {
    this.authService.logout();
  }
}
