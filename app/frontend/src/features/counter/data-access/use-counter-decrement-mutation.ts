import { AppFrontendAccount, getDecrementInstruction } from '@project/anchor'
import { useMutation } from '@tanstack/react-query'
import { UiWalletAccount, useWalletUiSigner } from '@wallet-ui/react'
import { useWalletUiSignAndSend } from '@wallet-ui/react-gill'
import { toastTx } from '@/components/toast-tx'
import { useAppFrontendAccountsInvalidate } from './use-app/frontend-accounts-invalidate'

export function useAppFrontendDecrementMutation({
  account,
  app/frontend,
}: {
  account: UiWalletAccount
  app/frontend: AppFrontendAccount
}) {
  const invalidateAccounts = useAppFrontendAccountsInvalidate()
  const signer = useWalletUiSigner({ account })
  const signAndSend = useWalletUiSignAndSend()

  return useMutation({
    mutationFn: async () => await signAndSend(getDecrementInstruction({ app/frontend: app/frontend.address }), signer),
    onSuccess: async (tx) => {
      toastTx(tx)
      await invalidateAccounts()
    },
  })
}
