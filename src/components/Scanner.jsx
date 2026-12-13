import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'
import { Icon } from './ui'

export default function Scanner({ onResult, onClose, demoCodes }) {
  const video = useRef(null)
  const [mode, setMode] = useState('starting')
  const cb = useRef(onResult)
  cb.current = onResult

  useEffect(() => {
    let stream, raf, stopped = false
    const demo = () => {
      setMode('demo')
      const tm = setTimeout(() => !stopped && cb.current(demoCodes[Math.floor(Math.random() * demoCodes.length)]), 1600)
      return () => clearTimeout(tm)
    }
    let cleanupDemo
    ;(async () => {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) { cleanupDemo = demo(); return }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) return stream.getTracks().forEach((tr) => tr.stop())
        video.current.srcObject = stream
        await video.current.play()
        setMode('camera')
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'code_128'] })
        const tick = async () => {
          if (stopped) return
          try {
            const codes = await detector.detect(video.current)
            if (codes[0]) return cb.current(codes[0].rawValue)
          } catch {}
          raf = requestAnimationFrame(tick)
        }
        tick()
      } catch {
        cleanupDemo = demo()
      }
    })()
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((tr) => tr.stop())
      cleanupDemo?.()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-[70] bg-inverse-surface grid place-items-center animate-enter" role="dialog" aria-label={t('scan.dialog')}>
      <video ref={video} playsInline muted className={mode === 'camera' ? 'absolute inset-0 w-full h-full object-cover' : 'hidden'} />
      <div className="relative w-[270px] h-[170px] rounded-xl border-[3px] border-sticker overflow-hidden shadow-[0_0_0_2000px_rgba(34,39,35,0.6)]">
        <span className="scan-line absolute inset-x-md h-0.5 bg-sticker shadow-[0_0_12px_#F5B82E]" />
      </div>
      <div className="absolute bottom-[120px] inset-x-xl text-center text-inverse-on-surface font-title text-title-md flex flex-col items-center gap-sm">
        <Icon name="qr_code_scanner" size={28} className="text-sticker" />
        {mode === 'camera' ? t('scan.camera') : mode === 'demo' ? t('scan.demo') : t('scan.starting')}
      </div>
      <button className="absolute top-[calc(env(safe-area-inset-top)+16px)] end-lg w-[44px] h-[44px] rounded-full grid place-items-center text-inverse-on-surface bg-on-primary/15 hover:bg-on-primary/25" onClick={onClose} aria-label={t('scan.close')}>
        <Icon name="close" size={22} />
      </button>
    </div>
  )
}
