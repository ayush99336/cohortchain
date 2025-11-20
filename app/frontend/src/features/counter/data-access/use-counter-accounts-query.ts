import { useSolana } from '@/components/solana/use-solana'
import { useQuery } from '@tanstack/react-query'
import { getAppFrontendProgramAccounts } from '@project/anchor'
import { useAppFrontendAccountsQueryKey } from './use-app/frontend-accounts-query-key'

export function useAppFrontendAccountsQuery() {
  const { client } = useSolana()

  return useQuery({
    queryKey: useAppFrontendAccountsQueryKey(),
    queryFn: async () => await getAppFrontendProgramAccounts(client.rpc),
  })
}
