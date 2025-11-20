import { useSolana } from '@/components/solana/use-solana'
import { WalletDropdown } from '@/components/wallet-dropdown'
import { AppHero } from '@/components/app-hero'
import { AppFrontendUiButtonInitialize } from './ui/app/frontend-ui-button-initialize'
import { AppFrontendUiList } from './ui/app/frontend-ui-list'
import { AppFrontendUiProgramExplorerLink } from './ui/app/frontend-ui-program-explorer-link'
import { AppFrontendUiProgramGuard } from './ui/app/frontend-ui-program-guard'

export default function AppFrontendFeature() {
  const { account } = useSolana()

  return (
    <AppFrontendUiProgramGuard>
      <AppHero
        title="AppFrontend"
        subtitle={
          account
            ? "Initialize a new app/frontend onchain by clicking the button. Use the program's methods (increment, decrement, set, and close) to change the state of the account."
            : 'Select a wallet to run the program.'
        }
      >
        <p className="mb-6">
          <AppFrontendUiProgramExplorerLink />
        </p>
        {account ? (
          <AppFrontendUiButtonInitialize account={account} />
        ) : (
          <div style={{ display: 'inline-block' }}>
            <WalletDropdown />
          </div>
        )}
      </AppHero>
      {account ? <AppFrontendUiList account={account} /> : null}
    </AppFrontendUiProgramGuard>
  )
}
