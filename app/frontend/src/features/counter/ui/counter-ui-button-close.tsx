import { AppFrontendAccount } from '@project/anchor'
import { UiWalletAccount } from '@wallet-ui/react'
import { Button } from '@/components/ui/button'

import { useAppFrontendCloseMutation } from '@/features/app/frontend/data-access/use-app/frontend-close-mutation'

export function AppFrontendUiButtonClose({ account, app/frontend }: { account: UiWalletAccount; app/frontend: AppFrontendAccount }) {
  const closeMutation = useAppFrontendCloseMutation({ account, app/frontend })

  return (
    <Button
      variant="destructive"
      onClick={() => {
        if (!window.confirm('Are you sure you want to close this account?')) {
          return
        }
        return closeMutation.mutateAsync()
      }}
      disabled={closeMutation.isPending}
    >
      Close
    </Button>
  )
}
