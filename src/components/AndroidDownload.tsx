import { useCallback, useEffect, useState } from 'react'
import {
  Download,
  Smartphone,
  X,
  Share,
  PlusSquare,
  ShieldCheck,
  CheckCircle2,
  FileDown,
  Settings,
} from 'lucide-react'
import { getInstallState, promptInstall, subscribeInstall } from '../lib/installPrompt'

type VersionInfo = {
  version: string
  apkUrl: string
  notes?: string
}

const DEFAULT_INFO: VersionInfo = {
  version: '1.0.0',
  apkUrl: '/downloads/app-release.apk',
  notes: 'Initial release',
}

type OS = 'android' | 'ios' | 'other'

function detectOS(): OS {
  if (typeof navigator === 'undefined') return 'other'
  const ua = navigator.userAgent || ''
  if (/Android/i.test(ua)) return 'android'
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios'
  // iPadOS 13+ reports as MacIntel; touch points reveal it is an iPad.
  if (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1) return 'ios'
  return 'other'
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * "Download for Android (APK)" section + install guide modal.
 * Android users see a highlighted APK download. iOS and desktop users see a
 * subtle PWA "Add to Home Screen" fallback.
 */
export default function AndroidDownload() {
  const [os] = useState<OS>(() => detectOS())
  const [info, setInfo] = useState<VersionInfo>(DEFAULT_INFO)
  const [size, setSize] = useState('')
  const [open, setOpen] = useState(false)
  const [installState, setInstallState] = useState(() => getInstallState())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const sync = () => setInstallState(getInstallState())
    return subscribeInstall(sync)
  }, [])

  useEffect(() => {
    let alive = true
    fetch('/downloads/version.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: VersionInfo | null) => {
        if (!alive || !data || !data.version || !data.apkUrl) return
        setInfo(data)
        return fetch(data.apkUrl, { method: 'HEAD', cache: 'no-store' })
      })
      .then((head) => {
        if (!alive || !head || !head.ok) return
        const len = Number(head.headers.get('content-length') || 0)
        setSize(formatBytes(len))
      })
      .catch(() => {
        // Keep defaults when the file is not deployed yet.
      })
    return () => {
      alive = false
    }
  }, [])

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  const openGuide = () => setOpen(true)

  const handlePwaInstall = async () => {
    if (installState.promptReady) {
      setBusy(true)
      try {
        await promptInstall()
      } finally {
        setBusy(false)
        setInstallState(getInstallState())
      }
    }
  }

  const isAndroid = os === 'android'

  return (
    <section id="android-app" className="border-b border-[#E4DED2] bg-[#F7F5F1]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-8 lg:py-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 max-w-2xl">
            <img
              src="/icons/icon-192.png"
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-2xl border border-[#12161F]/10 object-cover shadow-sm"
            />
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#F8920E]" />
                <span className="label-mono text-[10px] text-[#5A6068]">SCORPTEC APP</span>
              </div>
              <h2 className="mt-2 font-serif text-[26px] sm:text-[32px] leading-[1.08] tracking-[-0.01em] text-[#12161F]">
                Shop and book repairs <span className="italic">from your phone.</span>
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#12161F]/65">
                {isAndroid
                  ? 'Download the Android app (APK). Version ' + info.version + (size ? ' · ' + size : '') + '.'
                  : 'On a computer or iPhone? Install SCORPTEC as a web app, or open this page on an Android phone to download the APK.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {isAndroid ? (
              <button
                onClick={openGuide}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F8920E] px-6 py-3.5 text-sm font-bold text-[#12161F] shadow-sm transition hover:bg-[#E07F05]"
              >
                <Download size={17} /> Download for Android (APK)
              </button>
            ) : (
              <button
                onClick={openGuide}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#12161F]/20 bg-white px-6 py-3 text-sm font-semibold text-[#12161F] transition hover:border-[#12161F]"
              >
                <Smartphone size={16} /> Get the app
              </button>
            )}
            {os === 'ios' && installState.promptReady && !installState.installed && (
              <button
                onClick={handlePwaInstall}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#12161F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0B1220] disabled:opacity-60"
              >
                <PlusSquare size={16} /> Install web app
              </button>
            )}
          </div>
        </div>

        {os === 'ios' && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#E4DED2] bg-white px-4 py-2 text-[12px] text-[#5A6068]">
            <Share size={13} className="text-[#12161F]" />
            On iPhone or iPad: tap Share, then &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#0B1220]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apk-download-title"
          onClick={close}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-[#E4DED2] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="label-mono text-[10px] text-[#5A6068]">ANDROID APP</span>
                <h3 id="apk-download-title" className="mt-1 font-serif text-2xl leading-tight text-[#12161F]">
                  Install SCORPTEC on <span className="italic">Android</span>
                </h3>
              </div>
              <button
                onClick={close}
                aria-label="Close install guide"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E4DED2] text-[#12161F] transition hover:bg-[#F4F0E8]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#12161F]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F0E8] px-3 py-1.5">
                <Smartphone size={13} /> Version {info.version}
              </span>
              {size && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F0E8] px-3 py-1.5">
                  <FileDown size={13} /> {size}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-800">
                <ShieldCheck size={13} /> Signed release
              </span>
            </div>
            {info.notes && <p className="mt-3 text-[12.5px] text-[#5A6068]">{info.notes}</p>}

            {isAndroid ? (
              <>
                <ol className="mt-5 space-y-3">
                  <li className="flex items-start gap-4 rounded-2xl border border-[#E4DED2] bg-[#F7F5F1] p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#12161F] text-white">
                      <Download size={17} />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-[#12161F]">1. Tap &ldquo;Download APK&rdquo;</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#5A6068]">
                        If Chrome shows a warning, tap <strong>Download anyway</strong>.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-4 rounded-2xl border border-[#E4DED2] bg-[#F7F5F1] p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F8920E] text-[#12161F]">
                      <Settings size={17} />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-[#12161F]">2. Open the file and allow installs</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#5A6068]">
                        When asked, turn on <strong>Install unknown apps</strong> (Allow from this source) for your browser.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-4 rounded-2xl border border-[#E4DED2] bg-[#F7F5F1] p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#12161F] text-white">
                      <CheckCircle2 size={17} />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-[#12161F]">3. Tap Install and open SCORPTEC</p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#5A6068]">
                        The app icon appears on your Home Screen.
                      </p>
                    </div>
                  </li>
                </ol>

                <a
                  href={info.apkUrl}
                  download={`scorptec-v${info.version}.apk`}
                  onClick={close}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#F8920E] py-3.5 text-sm font-bold text-[#12161F] transition hover:bg-[#E07F05]"
                >
                  <Download size={16} /> Download APK{size ? ` (${size})` : ''}
                </a>
                <p className="mt-3 text-center text-[11px] text-[#5A6068]">
                  Android only. Safe, signed file from scorptec.shop.
                </p>
              </>
            ) : (
              <>
                <div className="mt-5 rounded-2xl border border-[#E4DED2] bg-[#F7F5F1] p-4">
                  <p className="text-[13px] font-semibold text-[#12161F]">The APK installs on Android phones only.</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#5A6068]">
                    {os === 'ios'
                      ? 'On iPhone or iPad, tap Share, then "Add to Home Screen" to get the app icon.'
                      : 'Open scorptec.shop on your Android phone to download the APK. On this device, use the Install App button in the top bar to add SCORPTEC to your desktop.'}
                  </p>
                </div>
                <div className="mt-4 flex flex-col sm:flex-row gap-2">
                  {installState.promptReady && !installState.installed ? (
                    <button
                      onClick={async () => {
                        await handlePwaInstall()
                        close()
                      }}
                      disabled={busy}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#12161F] py-3 text-sm font-semibold text-white transition hover:bg-[#0B1220] disabled:opacity-60"
                    >
                      <PlusSquare size={16} /> Install web app
                    </button>
                  ) : (
                    <a
                      href={info.apkUrl}
                      download
                      onClick={close}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#12161F]/20 bg-white py-3 text-sm font-semibold text-[#12161F] transition hover:border-[#12161F]"
                    >
                      <Download size={16} /> Download APK anyway
                    </a>
                  )}
                  <button
                    onClick={close}
                    className="flex-1 rounded-full border border-[#E4DED2] py-3 text-sm font-semibold text-[#12161F] transition hover:bg-[#F4F0E8]"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
