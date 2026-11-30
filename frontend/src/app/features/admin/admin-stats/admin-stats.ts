import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

interface StatItem { date: string; total: number; }
interface RankedStat { username: string; total: number; }
interface PostStatus { label: string; total: number; }

interface DashboardResponse {
  period: number;
  summary: {
    totalUsers: number; activeUsers: number; totalPosts: number;
    activePosts: number; inactivePosts: number; totalComments: number;
    totalLikes: number;
  };
  postStatus: PostStatus[];
  postsByDate: StatItem[];
  usersByDate: StatItem[];
  loginsByUser: RankedStat[];
  profileVisitsByUser: RankedStat[];
  likesByDate: StatItem[];
}

@Component({
  selector: 'app-admin-stats',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin-stats.html',
  styleUrl: './admin-stats.scss',
})
export class AdminStats implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  data: DashboardResponse | null = null;
  loading = false;
  error = '';
  selectedDays = 7;
  readonly periods = [7, 30, 90];

  ngOnInit(): void { this.loadStats(); }

  loadStats(): void {
    this.loading = true;
    this.error = '';
    this.data = null;
    this.http.get<DashboardResponse>(
      `http://localhost:3000/stats?days=${this.selectedDays}`,
    ).subscribe({
      next: response => {
        this.data = response;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Error al cargar estadísticas:', error);
        this.error = error.status === 403
          ? 'No tenés permisos para consultar las estadísticas.'
          : 'No se pudieron cargar las estadísticas. Intentá nuevamente.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  changePeriod(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if ([7, 30, 90].includes(value)) {
      this.selectedDays = value;
      this.loadStats();
    }
  }

  private buildBars(items: StatItem[]): { date: string; total: number; height: number }[] {
    const interval = this.selectedDays === 30 ? 7 : this.selectedDays === 90 ? 15 : 1;
    const groups: { date: string; total: number }[] = [];

    for (let index = 0; index < items.length; index += interval) {
      const group = items.slice(index, index + interval);
      if (group.length > 0) {
        groups.push({
          date: group[0].date,
          total: group.reduce((sum, item) => sum + item.total, 0),
        });
      }
    }

    const max = Math.max(1, ...groups.map(group => group.total));
    return groups.map(group => ({
      ...group,
      height: (group.total / max) * 100,
    }));
  }

  get postsBars(): { date: string; total: number; height: number }[] {
    return this.buildBars(this.data?.postsByDate ?? []);
  }

  get likesBars(): { date: string; total: number; height: number }[] {
    return this.buildBars(this.data?.likesByDate ?? []);
  }

  get usersLine(): string {
    const items = this.data?.usersByDate ?? [];
    if (items.length === 0) return '';
    return items.map((item, index) => {
      const x = items.length === 1 ? 300 : (index / (items.length - 1)) * 600;
      const y = 170 - (item.total / this.usersMax) * 150;
      return `${x},${y}`;
    }).join(' ');
  }

  shouldShowBarLabel(index: number, bars: StatItem[]): boolean {
    const day = Number(bars[index]?.date.slice(8, 10));
    const interval = bars.length > 31 ? 10 : 5;
    return index === 0 || index === bars.length - 1 || day === 1 || day % interval === 0;
  }

  formatBarDate(date: string): string {
    return date.slice(8, 10) + '/' + date.slice(5, 7);
  }

  get activePostsPercentage(): number {
    const total = this.data?.summary.totalPosts ?? 0;
    if (total === 0) return 0;
    return ((this.data?.summary.activePosts ?? 0) / total) * 100;
  }
}