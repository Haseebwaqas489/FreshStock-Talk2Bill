import { useCallback, useEffect, useRef, useState } from 'react'

const Rec = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

const ERRORS = {
  'not-allowed': 'denied',
  'service-not-allowed': 'denied',
  'no-speech': 'noSpeech',
  'audio-capture': 'noMic',
  network: 'network',
}

export function useSpeech({ lang, onResult }) {
  const [status, setStatus] = useState('idle') // idle | listening | error
  const [interim, setInterim] = useState('')
  const [error, setError] = useState(null)
  const rec = useRef(null)
  const finals = useRef([])
  const failed = useRef(false)
  const cb = useRef(onResult)
  cb.current = onResult
  const langRef = useRef(lang)
  langRef.current = lang

  useEffect(() => () => rec.current?.abort(), [])

  const start = useCallback(async () => {
    setInterim('')
    setError(null)
    if (!Rec) return
    if (!window.isSecureContext) { setError('insecure'); setStatus('error'); return }

    try {
      const p = await navigator.permissions?.query({ name: 'microphone' })
      if (p?.state === 'denied') { setError('denied'); setStatus('error'); return }
    } catch {}

    rec.current?.abort()
    const r = new Rec()
    r.lang = langRef.current
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 3
    finals.current = []
    failed.current = false

    r.onresult = (e) => {
      let live = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finals.current.push(Array.from(res, (alt) => alt.transcript.trim()))
        else live += res[0].transcript
      }
      setInterim(live || finals.current.map((f) => f[0]).join(' '))
    }
    r.onerror = (e) => {
      if (e.error === 'aborted') return
      failed.current = true
      setError(ERRORS[e.error] || 'generic')
      setStatus('error')
    }
    r.onend = () => {
      rec.current = null
      if (!failed.current) setStatus('idle')
      if (finals.current.length) {
        const rest = finals.current.slice(1).map((f) => f[0]).join(' ')
        const alts = finals.current[0].map((a) => `${a} ${rest}`.trim())
        finals.current = []
        cb.current(alts)
      }
    }
    rec.current = r
    try {
      r.start()
      setStatus('listening')
    } catch {
      setError('generic')
      setStatus('error')
    }
  }, [])

  const stop = useCallback(() => rec.current?.stop(), [])
  const reset = useCallback(() => { setError(null); setStatus('idle'); setInterim('') }, [])

  return { supported: Boolean(Rec), status, interim, error, start, stop, reset }
}
