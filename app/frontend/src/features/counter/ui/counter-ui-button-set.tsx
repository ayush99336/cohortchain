import { AppFrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'

import { useAppFrontendSetMutation } from '@/features/app/frontend/data-access/use-app/frontend-set-mutation'

export function AppFrontendUiButtonSet({ account, app/frontend }: { account: UiWalletAccount; app/frontend: AppFrontendAccount }) {
  const setMutation = useAppFrontendSetMutation({ account, app/frontend })

  return (
    <Button
      variant="outline"
      onClick={() => {
        const value = window.prompt('Set value to:', app/frontend.data.count.toString() ?? '0')
        if (!value || parseInt(value) === app/frontend.data.count || isNaN(parseInt(value))) {
          return
        }
        return setMutation.mutateAsync(parseInt(value))
      }}
      disabled={setMutation.isPending}
    >
      Set
    </Button>
  )
}
