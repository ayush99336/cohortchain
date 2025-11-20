import { AppFrontendAccount, getIncrementInstruction } from '@project/anchor'
import { UiWalletAccount, useWalletUiSigner } from '@wallet-ui/react'
import { useWalletUiSignAndSend } from '@wallet-ui/react-gill'
import { useMutation } from '@tanstack/react-query'
import { toastTx } from '@/components/toast-tx'
import { useAppFrontendAccountsInvalidate } from './use-app/frontend-accounts-invalidate'

export function useAppFrontendIncrementMutation({
  account,
  app/frontend,
}: {
  account: UiWalletAccount
  app/frontend: AppFrontendAccount
}) {
  const invalidateAccounts = useAppFrontendAccountsInvalidate()
  const signAndSend = useWalletUiSignAndSend()
  const signer = useWalletUiSigner({ account })

  return useMutation({
    mutationFn: async () => await signAndSend(getIncrementInstruction({ app/frontend: app/frontend.address }), signer),
    onSuccess: async (tx) => {
      toastTx(tx)
      await invalidateAccounts()
    },
  })
}
