import { LogOut } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { logOut } from '@/features/auth/authApi'
import { useRequiredUser } from '@/features/auth/auth-context'
import { profileFromUser } from '@/features/members/membersApi'
import { Avatar } from './Avatar'

export function UserMenu() {
  const profile = profileFromUser(useRequiredUser())

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Menú de usuario"
          className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <Avatar name={profile.displayName} size="md" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-56 max-w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-popover p-2 text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{profile.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => void logOut()}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-semibold outline-none data-[highlighted]:bg-secondary"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Salir
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
