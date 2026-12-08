import { useEffect, useState } from 'react'
import { isAdmin, subscribeOrders } from '../../lib/api'
import { subscribeLeads } from '../../lib/whatsappLeads'
import { toast } from '../../components/Toast'
import Login from './Login'
import Shell, { Wordmark } from './command/Shell'

function ping() {
  if (localStorage.getItem('cmd.sound') === 'off') return
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.value = 880
    g.gain.setValueAtTime(0.15, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    o.connect(g).connect(ctx.destination)
    o.start(); o.stop(ctx.currentTime + 0.4)
  } catch { /* audio blocked */ }
}

export default function AdminLayout() {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => { isAdmin().then(setOk).catch(() => setOk(false)) }, [])
  useEffect(() => {
    if (!ok) return
    return subscribeOrders((o) => {
      if (o?.code) {
        toast.success(`New order ${o.code} from ${o.customer_name}`)
        ping()
      }
    })
  }, [ok])
  // A Character Tee customer chose "Order on WhatsApp": ping, wherever the owner is in Admin.
  useEffect(() => {
    if (!ok) return
    return subscribeLeads((l) => {
      if (l?.ref) {
        toast.success(`New WhatsApp order ${l.ref} from ${l.name}`)
        ping()
      }
    })
  }, [ok])

  if (ok === null) return <div className="cmd grid place-items-center"><div className="flex flex-col items-center gap-4"><Wordmark size="lg" /><span className="h-6 w-6 animate-spin rounded-full border-2 border-cmd-line border-t-cmd-coral" /></div></div>
  if (!ok) return <div className="cmd cmd-legacy"><Login onDone={() => setOk(true)} /></div>
  return <Shell />
}
