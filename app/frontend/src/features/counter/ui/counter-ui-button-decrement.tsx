import { AppFrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'

import { useAppFrontendDecrementMutation } from '../data-access/use-app/frontend-decrement-mutation'

export function AppFrontendUiButtonDecrement({ account, app/frontend }: { account: UiWalletAccount; app/frontend: AppFrontendAccount }) {
  const decrementMutation = useAppFrontendDecrementMutation({ account, app/frontend })

  return (
    <Button variant="outline" onClick={() => decrementMutation.mutateAsync()} disabled={decrementMutation.isPending}>
      Decrement
    </Button>
  )
}
