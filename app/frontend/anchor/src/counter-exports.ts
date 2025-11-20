// Cohortchain Gill + Codama exports
// Expose useful types and helpers for interacting with the cohortchain Anchor program.
import { Account, getBase58Decoder, SolanaClient } from 'gill'
import { getProgramAccountsDecoded } from './helpers/get-program-accounts-decoded'
import { Cohortchain, COHORTCHAIN_DISCRIMINATOR, COHORTCHAIN_PROGRAM_ADDRESS, getCohortchainDecoder } from './client/js'
import CohortchainIDL from '../../target/idl/cohortchain.json'

export type CohortchainAccount = Account<Cohortchain, string>

// Re-export the generated IDL and all client helpers
export { CohortchainIDL }
export * from './client/js'

export function getCohortchainProgramAccounts(rpc: SolanaClient['rpc']) {
  return getProgramAccountsDecoded(rpc, {
    decoder: getCohortchainDecoder(),
    filter: getBase58Decoder().decode(COHORTCHAIN_DISCRIMINATOR),
    programAddress: COHORTCHAIN_PROGRAM_ADDRESS,
  })
}
