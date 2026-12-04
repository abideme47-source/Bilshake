'use client'

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import { ArrowLeft, StickyNote } from 'lucide-react'
import { useLanguage } from '@/lib/language'

const money = (value: number) => value.toLocaleString('en-US')
type SavedOrder = { number: number; trackingToken: string; items: Array<{ name: string; nameEn: string; nameAm: string; size: string | null; addOns: string[]; note: string; quantity: number; linePrice: number; imageUrl: string }>; total: number; timePlaced: string; status: string; lastUpdated: string }

function readSaved(token: string): SavedOrder | null {
  try {
    const list = JSON.parse(localStorage.getItem('bilshake-orders') || '[]') as SavedOrder[]
    return list.find((o) => o.trackingToken === token) || null
  } catch {
    return null
  }
}

function writeSaved(order: SavedOrder) {
  try {
    const list = JSON.parse(localStorage.getItem('bilshake-orders') || '[]') as SavedOrder[]
    const idx = list.findIndex((o) => o.trackingToken === order.trackingToken)
    if (idx >= 0) list[idx] = order
    else list.unshift(order)
    localStorage.setItem('bilshake-orders', JSON.stringify(list.slice(0, 20)))
  } catch {}
}

export function OrderTracking({ token }: { token: string }) {
  const { text, language } = useLanguage()
  const reducedMotion = useReducedMotion()
  const [order, setOrder] = useState<SavedOrder | null>(() => readSaved(token))
  const [notFound, setNotFound] = useState(false)
  const [offline, setOffline] = useState(false)
  const [failed, setFailed] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string | null>(() => {
    const s = readSaved(token)
    return s ? s.lastUpdated : null
  })

  useEffect(() => {
    let cancelled = false
    let delay = 20000
    let timer: number | null = null
    let inFlight = false

    const fetchOrder = async () => {
      if (inFlight) return
      inFlight = true
      const controller = new AbortController()
      const timeoutId = window.setTimeout(() => controller.abort(), 10000)
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(token)}`, { signal: controller.signal })
        window.clearTimeout(timeoutId)
        if (cancelled) return
        if (res.status === 404) { setNotFound(true); return }
        if (res.ok) {
          const data = await res.json()
          const mapped: SavedOrder = {
            number: Number(data.number),
            trackingToken: token,
            status: data.status,
            total: Number(data.total),
            items: data.items,
            timePlaced: (readSaved(token)?.timePlaced) || new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
          }
          setOrder(mapped)
          setOffline(false)
          setFailed(false)
          writeSaved(mapped)
          setLastUpdated(mapped.lastUpdated)
          delay = 20000
        } else {
          setOffline(false)
          setFailed(true)
          delay = Math.min(delay === 20000 ? 40000 : 60000, 60000)
        }
      } catch {
        window.clearTimeout(timeoutId)
        if (cancelled) return
        setOffline(true)
        const saved = readSaved(token)
        if (saved) setOrder(saved)
        if (!saved && !order) setFailed(true)
        delay = delay === 20000 ? 40000 : 60000
      } finally {
        inFlight = false
        if (!cancelled) {
          timer = window.setTimeout(fetchOrder, delay)
        }
      }
    }

    const onOnline = () => { setOffline(false); fetchOrder() }
    const onVisibility = () => { if (document.visibilityState === 'visible') fetchOrder() }

    fetchOrder()
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [token])

  if (notFound) {
    return <main className="flow-shell"><header className="flow-header"><Link href="/" className="flow-back" aria-label={text('Back to home')}><ArrowLeft/></Link></header><p className="tracking-missing">{text('Order not found')}</p></main>
  }
  if (!order) {
    if (failed) {
      return <main className="flow-shell"><header className="flow-header"><Link href="/" className="flow-back" aria-label={text('Back to home')}><ArrowLeft/></Link></header><p className="tracking-missing">Can't load this order. Check your connection.</p><button className="button subtle" type="button" onClick={() => window.location.reload()}>Retry</button></main>
    }
    return <main className="flow-shell"><header className="flow-header"><Link href="/" className="flow-back" aria-label={text('Back to home')}><ArrowLeft/></Link></header><p className="tracking-missing">Loading order</p></main>
  }
  const steps = ['pending', 'cooking', 'ready'] as const
  const active = steps.indexOf(order.status as typeof steps[number])
  if (active === -1) return <main className="flow-shell tracking-page"><header className="flow-header"><Link href="/" className="flow-back" aria-label={text('Back to home')}><ArrowLeft/></Link></header><p>{text('Order not found')}</p></main>
  return <motion.main className="flow-shell tracking-page" initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : .15 }}>
    <header className="flow-header"><Link href="/" className="flow-back" aria-label={text('Back to home')}><ArrowLeft/></Link><div><span className="eyebrow">{text('Order number')}</span><h1>#{String(order.number).padStart(3, '0')}</h1></div></header>
    {offline && <p className="tracking-offline">Last updated {lastUpdated ? new Date(lastUpdated).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''} · Offline. Will update when you're back online</p>}
    <ol className={`status-steps status-${order.status}`}>{steps.map((step, index) => <motion.li key={step} className={index < active ? 'complete' : index === active ? 'current' : 'future'} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : .3 }}><span className="status-dot">{index < active ? '✓' : ''}</span><strong>{text(step[0].toUpperCase() + step.slice(1))}</strong></motion.li>)}</ol>
    <section className="tracking-items"><h2>{text('Your order')}</h2>{order.items.map((item, index) => <article className="tracking-item" key={`${item.name}-${index}`}><div><strong>{language === 'am' && item.nameAm ? item.nameAm : item.nameEn ?? item.name}</strong><p>{[item.size, ...item.addOns].filter(Boolean).join(' · ')}</p>{item.note && <small className="order-note"><StickyNote size={13} aria-hidden="true"/><span>{text('Note')}: {item.note}</span></small>}<span>× {item.quantity}</span></div><b>{money(item.linePrice)} {text('Birr')}</b></article>)}
      <div className="order-total"><span>{text('Total')}</span><strong>{money(order.total)} {text('Birr')}</strong></div></section>
    <footer className="tracking-actions"><Link className="confirm-order" href="/menu/food">{text('Order more')}</Link><Link className="home-outline" href="/">{text('Back to home')}</Link></footer>
  </motion.main>
}