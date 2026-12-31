import type { UserRole } from '../types/admin'
import { useAuthStore } from '../stores/authStore'

/**
 * Client mirror of the backend's role floors, so the console hides actions a role cannot perform
 * instead of showing a button that answers 403. The backend stays authoritative; each entry names
 * the route that enforces it.
 */
const RANK: Record<UserRole, number> = {
  guest: 0,
  user: 1,
  member: 2,
  core: 3,
  coordinator: 4,
  founder: 5,
}

export type Permission =
  | 'events.manage' //         POST/PATCH/DELETE /events            core+
  | 'brackets.manage' //       POST /brackets, PATCH /matches/*     core+
  | 'brackets.reset' //        DELETE /brackets/:event_id           coordinator+
  | 'announcements.create' //  POST/PATCH /announcements            core+
  | 'announcements.delete' //  DELETE /announcements/:id            coordinator+
  | 'challenges.manage' //     POST/PATCH /challenges               core+
  | 'challenges.delete' //     DELETE /challenges/:id               coordinator+
  | 'hallOfFame.manage' //     POST/PATCH /hall-of-fame             core+
  | 'hallOfFame.delete' //     DELETE /hall-of-fame/:id             coordinator+
  | 'media.manage' //          POST /media/albums, moderate         core+
  | 'feedback.view' //         GET/PATCH /feedback                  core+
  | 'points.rules.view' //     GET /points/rules                    core+
  | 'points.rules.edit' //     PATCH /points/rules/:id              coordinator+
  | 'points.adjust' //         POST /points/adjust                  coordinator+
  | 'users.view' //            GET  /users                          coordinator+
  | 'users.manage' //          PATCH /users/:ref/role|status        coordinator+
  | 'whatsapp.manage' //       GET/PATCH /notifications/whatsapp/config coordinator+

const FLOOR: Record<Permission, UserRole> = {
  'events.manage': 'core',
  'brackets.manage': 'core',
  'brackets.reset': 'coordinator',
  'announcements.create': 'core',
  'announcements.delete': 'coordinator',
  'challenges.manage': 'core',
  'challenges.delete': 'coordinator',
  'hallOfFame.manage': 'core',
  'hallOfFame.delete': 'coordinator',
  'media.manage': 'core',
  'feedback.view': 'core',
  'points.rules.view': 'core',
  'points.rules.edit': 'coordinator',
  'points.adjust': 'coordinator',
  'users.view': 'coordinator',
  'users.manage': 'coordinator',
  'whatsapp.manage': 'coordinator',
}

export function rankOf(role: UserRole | undefined): number {
  return role ? RANK[role] ?? -1 : -1
}

export function can(role: UserRole | undefined, permission: Permission): boolean {
  return rankOf(role) >= RANK[FLOOR[permission]]
}

/** Roles `actor` may assign: strictly below their own rank, never founder (backend assertOutranks). */
export function assignableRoles(actor: UserRole | undefined): UserRole[] {
  const options: UserRole[] = ['user', 'member', 'core', 'coordinator']
  return options.filter((r) => rankOf(r) < rankOf(actor))
}

/** Hook form: `const allowed = useCan('points.adjust')`. */
export function useCan(permission: Permission): boolean {
  const role = useAuthStore((s) => s.user?.role)
  return can(role, permission)
}
