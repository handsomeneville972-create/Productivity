import { useEffect, useState } from 'react'
import { Download, X, Check } from 'lucide-react'
import { isStandaloneMode } from '../lib/installPrompt'

const DISMISSED_KEY = 'scorptec:apk-popup-dismissed'
const ACK_KEY = 'scorptec:apk-popup-installed-ack'

function isAcknowledged() {
  try { return localStorage.getItem(ACK_KEY) === '1' || localStorage.getItem(DISMISSED_KEY) === '1' } catch { return false }
}

export default function ApkDownloadPopup() {
  const [visible, setVisible] = useState(false)
  const [os, setOs] = useState<'android' | 'other'>('other')

  useEffect(() => {
    if (typeof navigator === 'undefined') return
    setOs(/Android/i.test(navigator.userAgent || '') ? 'android' : 'other')

    if (isStandaloneMode() || isAcknowledged()) return

    let activeSeconds = 0
    let interactions = 0
    let shown = false
    let timer: number | null = null

    const maybeShow = () => {
      if (shown) return
      if (isAcknowledged() || isStandaloneMode()) return
      const scrollDepth = (window.scrollY + window.innerHeight) / Math.max(1, document.documentElement.scrollHeight)
      const engaged = scrollDepth >= 0.5 || interactions >= 3
      if (activeSeconds >= 60 && engaged) {
        shown = true
        setVisible(true)
      }
    }

    const tick = () => {
      if (document.visibilityState === 'visible') {
        activeSeconds += 1
        maybeShow()
      }
    }
    timer = window.setInterval(tick, 1000)

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.closest('button') || t.closest('a'))) {
        interactions += 1
        maybeShow()
      }
    }
    const onScroll = () => maybeShow()

    window.addEventListener('click', onClick)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      if (timer) window.clearInterval(timer)
      window.removeEventListener('click', onClick)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  if (!visible) return null
  if (isStandaloneMode() || isAcknowledged()) return null

  const dismiss = () => {
    setVisible(false)
    try { localStorage.setItem(DISMISSED_KEY, '1') } catch { /* ignore */ }
  }
  const ack = () => {
    setVisible(false)
    try { localStorage.setItem(ACK_KEY, '1') } catch { /* ignore */ }
  }

  return (
    <div className="fixed inset-x-3 bottom-20 z-[65] sm:left-auto sm:right-5 sm:bottom-24 sm:w-[360px]">
      <div className="rounded-2xl border border-[#E4DED2] bg-white p-4 shadow-2xl shadow-black/20">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F8920E] text-[#12161F]">
            <Download size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-black text-[#12161F]">
              {os === 'android' ? 'Install the SCORPTEC app' : 'Get the SCORPTEC app'}
            </div>
            <p className="mt-0.5 text-xs text-[#5A6068] leading-snug">
              {os === 'android'
                ? 'Faster checkout, repair booking and order tracking on your phone. Download the Android APK.'
                : 'Open this site on an Android phone to download the app, or install it as a web app.'}
            </p>
          </div>
          <button onClick={dismiss} aria-label="Close" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#5A6068] hover:bg-[#F4F0E8]">
            <X size={14} />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {os === 'android' && (
            <a
              href="/downloads/app-release.apk"
              download
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F8920E] px-4 py-2 text-xs font-bold text-[#12161F] hover:bg-[#E07F05] transition"
            >
              <Download size={13} /> Download APK
            </a>
          )}
          <button
            onClick={ack}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DED2] bg-white px-4 py-2 text-xs font-semibold text-[#12161F] hover:border-[#A9A296] transition"
          >
            <Check size={13} /> Already downloaded
          </button>
          <button onClick={dismiss} className="text-xs font-medium text-[#5A6068] hover:text-[#12161F] ml-auto">
            Not now
          </button>
        </div>
      </div>
    </div>
  )
}