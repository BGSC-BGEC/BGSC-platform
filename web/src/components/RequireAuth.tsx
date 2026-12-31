import React from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { can, type Permission } from '../services/permissions'

const ALLOWED_ADMIN_ROLES = new Set(['member', 'core', 'coordinator', 'founder'])

export const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { status, user, logout } = useAuthStore()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-950 text-teal-400 font-mono">
        Authenticating...
      </div>
    )
  }

  if (status === 'unauthenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!ALLOWED_ADMIN_ROLES.has(user.role)) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-950 text-center px-4">
        <div className="max-w-md space-y-4">
          <h2 className="text-xl font-bold text-red-400">Access Restricted</h2>
          <p className="text-sm text-slate-400">
            This console is restricted to Members, Core members, Coordinators, and Founders.
            Signed in as <span className="text-slate-200 font-mono">{user.email}</span> ({user.role}).
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                void logout()
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 cursor-pointer transition-colors"
            >
              Sign Out &amp; Switch Account
            </button>
            <Link
              to="/"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-300 hover:text-white border border-slate-800 transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

export const RequirePermission: React.FC<{
  permission: Permission
  children: React.ReactNode
}> = ({ permission, children }) => {
  const role = useAuthStore((s) => s.user?.role)

  if (!can(role, permission)) {
    return (
      <div className="p-10 text-center border border-border rounded-xl bg-card space-y-3 max-w-lg mx-auto mt-10">
        <h2 className="text-base font-bold text-foreground">Restricted Section</h2>
        <p className="text-sm text-muted-foreground">
          Your current role (<span className="font-mono">{role ?? 'unknown'}</span>) does not have
          permission to view this page.
        </p>
        <Link
          to="/dashboard"
          className="inline-block px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
