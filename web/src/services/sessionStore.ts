// Where the web session lives. "Remember me" on: localStorage, survives a browser restart.
// Off: sessionStorage, gone when the tab closes. The choice itself is recorded in sessionStorage
// under `auth_remember`, so a page reload keeps the same store (a module variable would reset).
// Reads check localStorage first, then sessionStorage. Clearing a session clears both.
//
// ponytail: tokens stay readable by page script (XSS can read either store). Moving the refresh
// token to an HttpOnly cookie is the real fix and needs a backend change; add when that is scheduled.

const KEYS = ['auth_token', 'refresh_token', 'auth_user'] as const
export type SessionKey = (typeof KEYS)[number]

/** Called by login with the user's Remember-me choice. */
export function setRemember(remember: boolean): void {
  sessionStorage.setItem('auth_remember', remember ? '1' : '0')
}

function persistent(): boolean {
  // No marker means a session from before this change, or a fresh tab: keep it persistent.
  return sessionStorage.getItem('auth_remember') !== '0'
}

export function getSession(key: SessionKey): string | null {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key)
}

export function setSession(key: SessionKey, value: string): void {
  const target = persistent() ? localStorage : sessionStorage
  const other = persistent() ? sessionStorage : localStorage
  other.removeItem(key)
  target.setItem(key, value)
}

export function clearSession(): void {
  for (const key of KEYS) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  }
  sessionStorage.removeItem('auth_remember')
}
