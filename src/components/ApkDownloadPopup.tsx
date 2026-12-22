import { useEffect, useState } from 'react'
import { Check, Download, Smartphone, X } from 'lucide-react'
import { isNativeApp } from '../lib/installPrompt'

const ACK_KEY = 'scorptec:apk-popup-installed-ack'
const SNOOZE_KEY = 'scorptec:apk-popup-snooze'

function stored(key: string, area: Storage) {
  try { return area.getItem(key) === '1' } catch { return false }
}

function writeStored(key: string, area: Storage) {
  try { area.setItem(key, '1') } catch { /* ignore */ }
}

export default function ApkDownloadPopup() {
  const [visible, setVisible] = useState(false)
  const [android] = useState(() => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || ''))
  const [version, setVersion] = useState('')

  useEffect(() => {
    if (typeof navigator === 'undefined') return
    if (isNativeApp() || stored(ACK_KEY, localStorage) || stored(SNOOZE_KEY, sessionStorage)) return

    let seconds = 0
    let interacted = false
    let shown = false

    const maybeShow = () => {
      if (shown || !interacted || document.visibilityState !== 'visible') return
      if (seconds >= 60 && !isNativeApp() && !stored(ACK_KEY, localStorage)) {
        shown = true
        setVisible(true)
      }
    }

    const arm = () => {
      interacted = true
      maybeShow()
    }
    const tick = () => {
      if (interacted && document.visibilityState === 'visible') seconds += 1
      maybeShow()
    }

    const timer = window.setInterval(tick, 1000)
    window.addEventListener('pointerdown', arm, { passive: true })
    window.addEventListener('keydown', arm)
    window.addEventListener('scroll', arm, { passive: true })
    const onStorage = (event: StorageEvent) => {
      if (event.key === ACK_KEY && event.newValue === '1') setVisible(false)
    }
    window.addEventListener('storage', onStorage)

    fetch('/downloads/version.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.version) setVersion(String(data.version)) })
      .catch(() => {})

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
      window.removeEventListener('scroll', arm)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (!visible) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setVisible(false)
        writeStored(SNOOZE_KEY, sessionStorage)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible])

  if (!visible || isNativeApp()) return null

  const snooze = () => {
    setVisible(false)
    writeStored(SNOOZE_KEY, sessionStorage)
  }
  const ack = () => {
    setVisible(false)
    writeStored(ACK_KEY, localStorage)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0B1220]/55 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="apk-popup-title">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F8920E] text-[#12161F]">
            <Smartphone size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="apk-popup-title" className="text-base font-black text-[#12161F]">Install the SCORPTEC app</h2>
            <p className="mt-1 text-sm leading-snug text-[#5A6068]">
              {android
                ? `Download the Android app${version ? ` (${version})` : ''} for faster checkout, repair booking and order tracking.`
                : 'Open this shop on an Android phone to install the app. You can also save the APK and move it across.'}
            </p>
          </div>
          <button type="button" onClick={snooze} aria-label="Not now" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#5A6068] hover:bg-[#F4F0E8]">
            <X size={16} />
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <a
            href="/downloads/app-release.apk"
            download
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F8920E] px-4 py-2.5 text-sm font-bold text-[#12161F] hover:bg-[#E07F05]"
          >
            <Download size={15} /> Download APK
          </a>
          <button
            type="button"
            onClick={ack}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E4DED2] bg-white px-4 py-2.5 text-sm font-semibold text-[#12161F] hover:border-[#A9A296]"
          >
            <Check size={15} /> Already downloaded
          </button>
        </div>
        <button type="button" onClick={snooze} className="mt-3 w-full text-center text-xs font-medium text-[#5A6068] hover:text-[#12161F]">
          Not now
        </button>
      </div>
    </div>
  )
}
