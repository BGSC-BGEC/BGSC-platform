import { create } from 'zustand'
import type { AdminUser } from '../types/admin'
import { clearSession, getSession, setRemember, setSession } from '../services/sessionStore'
import { apiClient, onSessionExpired } from '../services/apiClient'

// Mock login must never be reachable from a production bundle.
const isMock = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'

interface LoginResponse {
  user: AdminUser & {
    points_balance?: number
  }
  tokens: {
    access_token: string
    refresh_token: string
  }
}

interface AuthState {
  user: AdminUser | null
  status: 'authenticated' | 'unauthenticated' | 'loading'
  login: (
    usernameOrEmail: string,
    password?: string,
    rememberMe?: boolean
  ) => Promise<void>
  loginWithGoogleCode: (loginCode: string) => Promise<void>
  logout: () => Promise<void>
}

const getInitialUser = (): AdminUser | null => {
  try {
    const raw = getSession('auth_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const initialUser = getInitialUser()

// Shared by password and Google login: both endpoints return { user, tokens }.
const applySession = (
  result: LoginResponse | null,
  set: (state: Partial<AuthState>) => void
) => {
  if (result && result.tokens) {
    setSession('auth_token', result.tokens.access_token)
    setSession('refresh_token', result.tokens.refresh_token)
  }

  if (result && result.user) {
    const mappedUser: AdminUser = {
      id: result.user.id,
      username: result.user.username,
      email: result.user.email,
      role: result.user.role,
      pointsBalance:
        result.user.points_balance ?? result.user.pointsBalance ?? 0,
    }

    setSession('auth_user', JSON.stringify(mappedUser))
    set({ status: 'authenticated', user: mappedUser })
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser,
  status: initialUser ? 'authenticated' : 'unauthenticated',

  login: async (
    usernameOrEmail: string,
    password = '',
    rememberMe = true
  ) => {
    set({ status: 'loading' })

    // 1. Mock Mode
    if (isMock) {
      await new Promise((resolve) => setTimeout(resolve, 250))
      const mockUser: AdminUser = {
        id: 'usr-dev-01',
        username: usernameOrEmail,
        email: `${usernameOrEmail}@bgsc.in`,
        role: 'coordinator',
        pointsBalance: 1250,
      }
      setRemember(rememberMe)
      setSession('auth_user', JSON.stringify(mockUser))
      set({ status: 'authenticated', user: mockUser })
      return
    }

    try {
      const result = await apiClient.post<LoginResponse>('/auth/login', {
        login: usernameOrEmail,
        password,
        client: 'web',
      })

      setRemember(rememberMe)
      applySession(result, set)
    } catch (err) {
      set({ status: 'unauthenticated', user: null })
      throw err
    }
  },

  loginWithGoogleCode: async (loginCode: string) => {
    set({ status: 'loading' })
    try {
      const result = await apiClient.post<LoginResponse>('/auth/google/exchange', {
        login_code: loginCode,
      })
      applySession(result, set)
    } catch (err) {
      set({ status: 'unauthenticated', user: null })
      throw err
    }
  },

  logout: async () => {
    const refreshToken = getSession('refresh_token')
    if (refreshToken) {
      try {
        await apiClient.post('/auth/logout', { refresh_token: refreshToken })
      } catch (err) {
        console.warn(
          '[authStore] Server-side logout failed (proceeding with local cleanup):',
          err
        )
      }
    }
    clearSession()
    set({ user: null, status: 'unauthenticated' })
  },
}))

// Refresh token rejected by the server: drop to logged-out so RequireAuth
// redirects to /login instead of showing a page full of 401 errors.
onSessionExpired(() => {
  useAuthStore.setState({ user: null, status: 'unauthenticated' })
})

// Cross-tab sync: another tab logged in, rotated tokens or logged out.
// Token rotation needs no action here since apiClient reads localStorage per request.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    const loggedOut =
      e.key === null ||
      (e.key === 'auth_user' && e.newValue === null) ||
      (!isMock && e.key === 'refresh_token' && e.newValue === null)
    if (loggedOut) {
      if (useAuthStore.getState().user) {
        useAuthStore.setState({ user: null, status: 'unauthenticated' })
      }
      return
    }
    if (e.key === 'auth_user' && e.newValue) {
      try {
        useAuthStore.setState({
          user: JSON.parse(e.newValue) as AdminUser,
          status: 'authenticated',
        })
      } catch {
        // Ignore malformed value written by another tab
      }
    }
  })
}

export default useAuthStore