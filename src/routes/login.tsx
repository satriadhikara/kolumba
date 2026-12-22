import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { getSessionFn, loginFn } from '@/server/auth'
import { Brand } from '@/components/brand'
import { Plumage } from '@/components/plumage'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    // If already authenticated, redirect to mail
    const session = await getSessionFn()
    if (session) {
      throw redirect({ to: '/mail/$mailboxId', params: { mailboxId: 'inbox' } })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const password = useRef<HTMLInputElement>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)

    try {
      const result = await loginFn({
        data: {
          username: formData.get('username') as string,
          password: formData.get('password') as string,
        },
      })

      if (result.error) {
        setError(result.error)
        password.current?.select()
      } else {
        await navigate({
          to: '/mail/$mailboxId',
          params: { mailboxId: 'inbox' },
        })
      }
    } catch {
      setError('Kolumba did not answer. Check your connection and try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col bg-card text-card-foreground md:flex-row">
      <Plumage className="h-[26dvh] w-full shrink-0 bg-sidebar [--bar-a:oklch(0.33_0.035_255)] [--bar-b:oklch(0.27_0.03_258)] [--edge:oklch(0.9_0.015_242/0.35)] [--vane-a:oklch(0.8_0.024_242)] [--vane-b:oklch(0.7_0.03_245)] md:h-auto md:w-[46%] lg:w-[54%] dark:[--bar-a:oklch(0.17_0.015_255)] dark:[--bar-b:oklch(0.14_0.012_258)] dark:[--edge:oklch(0.62_0.03_245/0.3)] dark:[--vane-a:oklch(0.43_0.03_245)] dark:[--vane-b:oklch(0.34_0.028_248)]" />

      <div className="flex flex-1 flex-col px-6 pt-7 pb-10 md:px-12 md:pt-10 lg:px-16">
        <Brand />
        <div className="w-full max-w-sm pt-10 md:my-auto md:py-10">
          <h1 className="text-[2rem] leading-[1.15] font-semibold text-balance lg:text-[2.5rem]">
            Sign in to your mail
          </h1>
          <p className="mt-2 text-muted-foreground">
            Use the account from your Stalwart server.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="username" className="block font-medium">
                Username or email address
              </label>
              <Input
                id="username"
                name="username"
                type="text"
                required
                autoFocus
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="username"
                aria-describedby={error ? 'login-error' : undefined}
                className="h-12 md:text-base"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block font-medium">
                Password
              </label>
              <div className="relative">
                <Input
                  ref={password}
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  aria-describedby={error ? 'login-error' : undefined}
                  className="h-12 pr-12 md:text-base"
                />
                <IconButton
                  type="button"
                  icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                  label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((shown) => !shown)}
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground pointer-coarse:right-0.5"
                />
              </div>
            </div>

            {error && (
              <p id="login-error" role="alert" className="text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="h-12 w-full text-base"
              disabled={isLoading}
            >
              {isLoading ? 'Signing in' : 'Sign in'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  )
}
