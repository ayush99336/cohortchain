import { Button } from '@/components/ui/button'
import { UiWalletAccount } from '@wallet-ui/react'

import { useAppFrontendInitializeMutation } from '@/features/app/frontend/data-access/use-app/frontend-initialize-mutation'

export function AppFrontendUiButtonInitialize({ account }: { account: UiWalletAccount }) {
  const mutationInitialize = useAppFrontendInitializeMutation({ account })

  return (
    <Button onClick={() => mutationInitialize.mutateAsync()} disabled={mutationInitialize.isPending}>
      Initialize AppFrontend {mutationInitialize.isPending && '...'}
    </Button>
  )
}
