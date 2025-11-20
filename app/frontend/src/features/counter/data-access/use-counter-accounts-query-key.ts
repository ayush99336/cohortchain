import { useSolana } from '@/components/solana/use-solana'

export function useAppFrontendAccountsQueryKey() {
  const { cluster } = useSolana()

  return ['app/frontend', 'accounts', { cluster }]
}
