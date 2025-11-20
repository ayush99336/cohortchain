import { APP_FRONTEND_PROGRAM_ADDRESS } from '@project/anchor'
import { AppExplorerLink } from '@/components/app-explorer-link'
import { ellipsify } from '@wallet-ui/react'

export function AppFrontendUiProgramExplorerLink() {
  return <AppExplorerLink address={APP_FRONTEND_PROGRAM_ADDRESS} label={ellipsify(APP_FRONTEND_PROGRAM_ADDRESS)} />
}
