import { useEffect, useState } from 'react'
import { Download, Share, PlusSquare, X, MoreVertical, CheckCircle2 } from 'lucide-react'
import {
  getInstallState,
  promptInstall,
  subscribeInstall,
} from '../lib/installPrompt'

const DISMISS_KEY = 'scorptec:install-banner-dismissed'

type Props = {
  /** `button` = compact pill for the header. `banner` = fixed bottom prompt. */
  variant?: 'button' | 'banner'
  className?: string
}

/**
 * Custom "Install App" call to action.
 * - Chromium: triggers the saved `beforeinstallprompt` event.
 * - iOS/iPadOS: opens a small modal with the Share > Add to Home Screen steps.
 * - Already installed or unsupported: renders nothing.
 */
export default function InstallAppCTA({ variant = 'button', className = '' }: Props) {
  const [state, setState] = useState(() => getInstallState())
  const [showIosHelp, setShowIosHelp] = useState(false)
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const sync = () => setState(getInstallState())
    sync()
    return subscribeInstall(sync)
  }, [])

  // Nothing to show: installed (standalone), or no prompt and not iOS.
  const canInstall = !state.installed && (state.promptReady || state.ios)
  if (!canInstall) return null
  if (variant === 'banner' && dismissed) return null

  const handleClick = async () => {
    if (state.promptReady) {
      setBusy(true)
      try {
        const outcome = await promptInstall()
        setBusy(false)
        if (outcome === 'accepted') {
          setState(getInstallState())
          setShowIosHelp(false)
        }
      } catch {
        setBusy(false)
      }
      return
    }
    if (state.ios) setShowIosHelp(true)
  }

  const dismissBanner = () => {
    setDismissed(true)
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // storage blocked; just hide for this page view
    }
  }

  const closeHelp = () => setShowIosHelp(false)

  const iosHelpModal = showIosHelp && (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      onClick={closeHelp}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-[#E4DED2]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="label-mono text-[10px] text-[#5A6068]">INSTALL SCORPTEC</span>
            <h3 id="ios-install-title" className="mt-1 font-serif text-2xl leading-tight text-[#12161F]">
              Add the app to your <span className="italic">Home Screen</span>
            </h3>
          </div>
          <button
            onClick={closeHelp}
            aria-label="Close install instructions"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E4DED2] text-[#12161F] hover:bg-[#F4F0E8] transition"
          >
            <X size={16} />
          </button>
        </div>

        <ol className="mt-5 space-y-3">
          <li className="flex items-center gap-4 rounded-2xl bg-[#F7F5F1] p-4 border border-[#E4DED2]">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#12161F] text-white">
              <Share size={18} />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-[#12161F]">1. Tap the Share icon in your browser bar</p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-[#5A6068]">
                <MoreVertical size={12} /> In Chrome for iOS, open the menu (⋯) first
              </p>
            </div>
          </li>
          <li className="flex items-center gap-4 rounded-2xl bg-[#F7F5F1] p-4 border border-[#E4DED2]">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F8920E] text-[#12161F]">
              <PlusSquare size={18} />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-[#12161F]">2. Scroll down and tap &ldquo;Add to Home Screen&rdquo;</p>
              <p className="mt-0.5 text-[11.5px] text-[#5A6068]">Then tap &ldquo;Add&rdquo;. SCORPTEC opens like an app.</p>
            </div>
          </li>
        </ol>

        <button
          onClick={closeHelp}
          className="mt-5 w-full rounded-full bg-[#12161F] py-3 text-sm font-semibold text-white transition hover:bg-[#0B1220]"
        >
          Got it
        </button>
      </div>
    </div>
  )

  if (variant === 'banner') {
    return (
      <>
        <div
          className={`fixed inset-x-3 bottom-3 z-[60] sm:left-auto sm:right-5 sm:bottom-5 sm:w-[380px] ${className}`}
          role="region"
          aria-label="Install the SCORPTEC app"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#12161F] p-3 pr-2 text-white shadow-2xl shadow-black/30">
            <img
              src="/icons/icon-192.png"
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold leading-tight">Install the SCORPTEC app</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-white/65">
                {state.ios ? 'Add it to your Home Screen in two taps.' : 'Open it from your desktop or Home Screen, faster.'}
              </p>
            </div>
            <button
              onClick={handleClick}
              disabled={busy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F8920E] px-3.5 py-2 text-[12px] font-bold text-[#12161F] transition hover:bg-[#E07F05] disabled:opacity-60"
            >
              <Download size={14} /> {busy ? 'Opening…' : 'Install'}
            </button>
            <button
              onClick={dismissBanner}
              aria-label="Dismiss install prompt"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <X size={15} />
            </button>
          </div>
        </div>
        {iosHelpModal}
      </>
    )
  }

  // Header button variant
  return (
    <>
      <button
        onClick={handleClick}
        disabled={busy}
        className={`hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#12161F]/15 bg-[#F8920E] px-3.5 py-2 text-xs font-semibold text-[#12161F] transition hover:bg-[#E07F05] disabled:opacity-60 ${className}`}
        aria-label="Install the SCORPTEC app"
      >
        {state.installed ? <CheckCircle2 size={14} /> : <Download size={14} />}
        {busy ? 'Opening…' : 'Install App'}
      </button>
      {iosHelpModal}
    </>
  )
}
