import { AppFrontendUiCard } from './app/frontend-ui-card'
import { useAppFrontendAccountsQuery } from '@/features/app/frontend/data-access/use-app/frontend-accounts-query'
import { UiWalletAccount } from '@wallet-ui/react'

export function AppFrontendUiList({ account }: { account: UiWalletAccount }) {
  const app/frontendAccountsQuery = useAppFrontendAccountsQuery()

  if (app/frontendAccountsQuery.isLoading) {
    return <span className="loading loading-spinner loading-lg"></span>
  }

  if (!app/frontendAccountsQuery.data?.length) {
    return (
      <div className="text-center">
        <h2 className={'text-2xl'}>No accounts</h2>
        No accounts found. Initialize one to get started.
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {app/frontendAccountsQuery.data?.map((app/frontend) => (
        <AppFrontendUiCard account={account} key={app/frontend.address} app/frontend={app/frontend} />
      ))}
    </div>
  )
}
