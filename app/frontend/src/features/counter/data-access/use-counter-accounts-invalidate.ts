import { useQueryClient } from '@tanstack/react-query'
import { useAppFrontendAccountsQueryKey } from './use-app/frontend-accounts-query-key'

export function useAppFrontendAccountsInvalidate() {
  const queryClient = useQueryClient()
  const queryKey = useAppFrontendAccountsQueryKey()

  return () => queryClient.invalidateQueries({ queryKey })
}
