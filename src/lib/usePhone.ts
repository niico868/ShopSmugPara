import { useEffect, useState } from 'react'

/**
 * Phones get their own, simpler layout (owner, 28 Dec 2026): the shop opens straight on the products.
 * Tablets and computers (768px and up, Tailwind's `md`) keep the full site with its layers and motion.
 */
export const PHONE_QUERY = '(max-width: 767px)'

const matches = () => typeof window !== 'undefined' && !!window.matchMedia?.(PHONE_QUERY).matches

export function usePhone() {
  const [phone, setPhone] = useState(matches)
  useEffect(() => {
    const mq = window.matchMedia?.(PHONE_QUERY)
    if (!mq) return
    const on = () => setPhone(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return phone
}
