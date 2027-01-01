import IconGitHub from '~icons/lucide/github'
import { GITHUB_URL } from '@/lib/site'
import { cn } from '@/lib/utils'

export function GitHubLink({ className }: { className?: string }) {
  return (
    <a
      href={GITHUB_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="GitHub, opens in a new tab"
      title="GitHub"
      className={cn(
        'grid size-9 shrink-0 place-content-center rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <IconGitHub aria-hidden className="size-5" />
    </a>
  )
}
