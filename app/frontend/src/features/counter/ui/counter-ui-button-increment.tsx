import { AppFrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'
import { useAppFrontendIncrementMutation } from '../data-access/use-app/frontend-increment-mutation'

export function AppFrontendUiButtonIncrement({ account, app/frontend }: { account: UiWalletAccount; app/frontend: AppFrontendAccount }) {
  const incrementMutation = useAppFrontendIncrementMutation({ account, app/frontend })

  return (
    <Button variant="outline" onClick={() => incrementMutation.mutateAsync()} disabled={incrementMutation.isPending}>
      Increment
    </Button>
  )
}
