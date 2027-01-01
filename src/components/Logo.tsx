import { Link } from 'react-router-dom'

export function Logo({ hidesNameOnPhones = false }) {
  return (
    <Link
      to="/"
      className="flex h-9 shrink-0 items-center gap-2 rounded-md text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <img src="/favicon.svg" alt="" width="28" height="28" />
      <span className={hidesNameOnPhones ? 'max-sm:sr-only' : undefined}>Popmesh</span>
    </Link>
  )
}
