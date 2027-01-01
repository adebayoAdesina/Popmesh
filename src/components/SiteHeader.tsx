import { NavLink } from 'react-router-dom'
import { GitHubLink } from '@/components/GitHubLink'
import { Logo } from '@/components/Logo'

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between gap-4 py-5">
      <Logo />
      <nav aria-label="Main" className="flex items-center gap-2">
        <NavLink
          to="/how-it-works"
          className="flex h-9 items-center rounded-md px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:font-medium aria-[current=page]:text-primary"
        >
          How it works
        </NavLink>
        <GitHubLink />
      </nav>
    </header>
  )
}
