import { api, cleanParams } from '../api/client';
import type {
  EventLeaderboard,
  GlobalLeaderboard,
  LeaderboardDomain,
  LeaderboardEntry,
  LeaderboardPeriod,
  LeaderboardSource,
} from '../api/types';

export interface GlobalQuery {
  period?: LeaderboardPeriod;
  domain?: LeaderboardDomain;
  source?: LeaderboardSource;
  page?: number;
  limit?: number;
}

export interface MyGlobalRank {
  period: LeaderboardPeriod;
  domain: LeaderboardDomain;
  source: LeaderboardSource;
  user_id: string;
  rank: number | null;
  points: number;
  total: number;
}

export class LeaderboardRepository {
  /** GET /leaderboards/global — season points across members. `source=challenge` is the challenge board. */
  global(query: GlobalQuery = {}): Promise<GlobalLeaderboard> {
    return api.get<GlobalLeaderboard>('/leaderboards/global', {
      params: cleanParams({ limit: 50, page: 1, ...query }),
    });
  }

  /** GET /leaderboards/global/me — direct O(log N) lookup for the authenticated member's rank. */
  myGlobalRank(query: Omit<GlobalQuery, 'page' | 'limit'> = {}): Promise<MyGlobalRank> {
    return api.get<MyGlobalRank>('/leaderboards/global/me', {
      params: cleanParams(query),
    });
  }

  /**
   * Look up the signed-in member's global rank via `/leaderboards/global/me` (works past rank 500
   * with a single request; falls back to paging only if the endpoint is unavailable).
   */
  async findMyGlobalRank(userId: string, query: GlobalQuery = {}, maxPages = 5) {
    try {
      const me = await this.myGlobalRank({
        period: query.period,
        domain: query.domain,
        source: query.source,
      });
      if (me.rank === null) return null;
      return {
        rank: me.rank,
        user_id: me.user_id || userId,
        display_name: '',
        username: '',
        avatar_url: null as string | null,
        points: me.points,
      };
    } catch {
      for (let page = 1; page <= maxPages; page += 1) {
        const res = await this.global({ ...query, page, limit: 100 }).catch(() => null);
        if (!res || !Array.isArray(res.standings)) break;
        const mine = res.standings.find((s) => s.user_id === userId);
        if (mine) return mine;
        if (page >= (res.total_pages ?? 1)) break;
      }
      return null;
    }
  }

  /** GET /leaderboards/events/:ref */
  event(eventRef: string, params: { page?: number; limit?: number; search?: string } = {}): Promise<EventLeaderboard> {
    return api.get<EventLeaderboard>(`/leaderboards/events/${encodeURIComponent(eventRef)}`, {
      params: cleanParams({ limit: 50, ...params }),
    });
  }

  /** GET /leaderboards/events/:ref/me — 404 entry_not_found when not participating. */
  myEventEntry(eventRef: string): Promise<LeaderboardEntry> {
    return api.get<LeaderboardEntry>(`/leaderboards/events/${encodeURIComponent(eventRef)}/me`);
  }
}

export const leaderboardRepository = new LeaderboardRepository();
