import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService, AuthUser } from '../../core/service/auth.service';
import { Post, PostsService } from '../../core/service/posts';
import { PostCard } from '../publications/post-card/post-card';
import { environment } from '../../../environments/environment';

interface PublicProfile {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  description?: string;
  profileImage?: string;
  createdAt?: string;
}

@Component({
  selector: 'app-profile',
  imports: [RouterLink, DatePipe, PostCard],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile implements OnInit, OnDestroy {
  isSidebarExpanded = true;
  currentUser: AuthUser | null = null;
  profileUser: AuthUser | PublicProfile | null = null;
  isOwnProfile = true;
  loadingProfile = false;
  profileError = '';
  posts: Post[] = [];
  loadingPosts = false;

  private readonly apiUrl = environment.apiUrl.replace(/\/auth\/?$/, '');
  private allowHover = false;
  private sidebarTimeout?: ReturnType<typeof setTimeout>;

  constructor(
    private cdr: ChangeDetectorRef,
    private authService: AuthService,
    private postsService: PostsService,
    private route: ActivatedRoute,
    private http: HttpClient,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    this.route.paramMap.subscribe((params) => {
      const profileId = params.get('id');
      this.isOwnProfile = !profileId || profileId === this.currentUser?.id;

      if (this.isOwnProfile) {
        this.profileUser = this.currentUser;
        if (this.currentUser) this.loadPosts(this.currentUser.id);
      } else {
        this.loadPublicProfile(profileId!);
      }
    });

    this.sidebarTimeout = setTimeout(() => {
      this.isSidebarExpanded = false;
      this.allowHover = true;
      this.cdr.detectChanges();
    }, 1000);
  }

  onSidebarMouseEnter(): void {
    if (this.allowHover) this.isSidebarExpanded = true;
  }

  onSidebarMouseLeave(): void {
    if (this.allowHover) this.isSidebarExpanded = false;
  }

  private loadPublicProfile(userId: string): void {
    this.loadingProfile = true;
    this.loadingPosts = true;
    this.profileError = '';
    this.posts = [];

    this.http.get<PublicProfile>(`${this.apiUrl}/users/${userId}/public`).subscribe({
      next: (profile) => {
        this.profileUser = profile;
        this.loadingProfile = false;
        this.loadPosts(userId);
      },
      error: (error) => {
        console.error('Error al cargar el perfil:', error);
        this.profileError = 'No se pudo encontrar este perfil.';
        this.loadingProfile = false;
        this.loadingPosts = false;
      },
    });
  }

  private loadPosts(userId: string): void {
    this.loadingPosts = true;
    this.postsService.getPosts('date', 0, 3, userId).subscribe({
      next: (response) => {
        this.posts = response.posts;
        this.loadingPosts = false;
      },
      error: (error) => {
        console.error('Error al cargar las publicaciones del perfil:', error);
        this.loadingPosts = false;
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }

  ngOnDestroy(): void {
    if (this.sidebarTimeout) clearTimeout(this.sidebarTimeout);
  }
}