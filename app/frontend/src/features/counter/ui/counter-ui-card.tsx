import { AppFrontendAccount } from '@project/anchor'
import { ellipsify, UiWalletAccount } from '@wallet-ui/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AppExplorerLink } from '@/components/app-explorer-link'
import { AppFrontendUiButtonClose } from './app/frontend-ui-button-close'
import { AppFrontendUiButtonDecrement } from './app/frontend-ui-button-decrement'
import { AppFrontendUiButtonIncrement } from './app/frontend-ui-button-increment'
import { AppFrontendUiButtonSet } from './app/frontend-ui-button-set'

export function AppFrontendUiCard({ account, app/frontend }: { account: UiWalletAccount; app/frontend: AppFrontendAccount }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>AppFrontend: {app/frontend.data.count}</CardTitle>
        <CardDescription>
          Account: <AppExplorerLink address={app/frontend.address} label={ellipsify(app/frontend.address)} />
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4 justify-evenly">
          <AppFrontendUiButtonIncrement account={account} app/frontend={app/frontend} />
          <AppFrontendUiButtonSet account={account} app/frontend={app/frontend} />
          <AppFrontendUiButtonDecrement account={account} app/frontend={app/frontend} />
          <AppFrontendUiButtonClose account={account} app/frontend={app/frontend} />
        </div>
      </CardContent>
    </Card>
  )
}
