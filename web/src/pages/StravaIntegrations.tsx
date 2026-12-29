import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react'

/**
 * Browser landing page for Strava OAuth callbacks (`GET /strava/callback` redirects here when
 * STRAVA_APP_RETURN_URL is unset or when Strava is connected from a desktop/mobile browser).
 */
export const StravaIntegrations: React.FC = () => {
  const [params] = useSearchParams()
  const status = params.get('strava')

  const isSuccess = status === 'authorized' || status === 'connected'
  const isDenied = status === 'denied'

  const hash = typeof window !== 'undefined' ? window.location.hash : ''
  const appReturnHref = `bgsc://strava/callback${window.location.search}${hash}`

  return (
    <div className="min-h-screen grid place-items-center bg-slate-950 text-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4 text-center shadow-lg">
        {isSuccess ? (
          <>
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h1 className="text-lg font-bold">Strava Authorization Received</h1>
            <p className="text-sm text-slate-400">
              Your Strava authorization succeeded. Tap below to return to the BGSC mobile app and
              complete linking your account.
            </p>
            <a
              href={appReturnHref}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
            >
              <span>Return to BGSC App</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </>
        ) : (
          <>
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
            <h1 className="text-lg font-bold">
              {isDenied ? 'Strava Connection Cancelled' : 'Strava Integration'}
            </h1>
            <p className="text-sm text-slate-400">
              {isDenied
                ? 'You cancelled Strava authorization. You can reconnect anytime from the BGSC mobile app.'
                : status
                  ? `Strava returned status "${status}". Please retry from the BGSC mobile app.`
                  : 'Connect and sync your Strava activities from the BGSC mobile app under Profile → Strava.'}
            </p>
          </>
        )}

        <div className="pt-2 flex items-center justify-center gap-4 text-xs text-slate-400">
          <Link to="/dashboard" className="hover:text-white underline">
            Open Console
          </Link>
          <Link to="/" className="hover:text-white underline">
            BGSC Home
          </Link>
        </div>
      </div>
    </div>
  )
}

export default StravaIntegrations
