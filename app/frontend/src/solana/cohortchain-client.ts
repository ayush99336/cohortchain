// Minimal Cohortchain client utilities (Anchor JS style) bypassing Codama for now.
// Mirrors logic from tests/cohortchain.ts
import * as anchor from '@coral-xyz/anchor'
import { web3 } from '@coral-xyz/anchor'
import { TOKEN_PROGRAM_ID, createMint, getOrCreateAssociatedTokenAccount } from '@solana/spl-token'

// Program constants (deployed to devnet)
export const COHORTCHAIN_PROGRAM_ID = new web3.PublicKey('Eo2cqxwrNwa8M2K2qWtB7fVcrBrGMZjH9aDoBh4onUvi')

// Create provider from connection and wallet
export function createProvider(connection: web3.Connection, wallet: any): anchor.AnchorProvider {
  return new anchor.AnchorProvider(connection, wallet, anchor.AnchorProvider.defaultOptions())
}

export function getProgram(idl: any, provider: anchor.AnchorProvider): anchor.Program {
  // Anchor.Program constructor signature: (idl, programId, provider)
  // Use BorshCoder to avoid account introspection issues in browser
  try {
    const coder = new anchor.BorshCoder(idl)
    return new anchor.Program(idl, provider, coder)
  } catch (e) {
    console.warn('Failed to create program with coder, trying without:', e)
    // Fallback to basic program creation
    return new anchor.Program(idl, provider)
  }
}

// PDA helpers
export function deriveClassPda(admin: web3.PublicKey, className: string): [web3.PublicKey, number] {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('class'), admin.toBuffer(), Buffer.from(className)],
    COHORTCHAIN_PROGRAM_ID,
  )
}

export function deriveBuilderPda(classPda: web3.PublicKey, builder: web3.PublicKey): [web3.PublicKey, number] {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('builder'), classPda.toBuffer(), builder.toBuffer()],
    COHORTCHAIN_PROGRAM_ID,
  )
}

export function deriveMintAuthorityPda(classPda: web3.PublicKey, builder: web3.PublicKey): [web3.PublicKey, number] {
  return web3.PublicKey.findProgramAddressSync(
    [Buffer.from('mint_authority'), classPda.toBuffer(), builder.toBuffer()],
    COHORTCHAIN_PROGRAM_ID,
  )
}

// Instruction wrappers (require a loaded IDL). Caller passes `idl` from root import.
export async function ixCreateClass(
  program: anchor.Program,
  admin: web3.PublicKey,
  className: string,
  certUri: string,
) {
  const [classPda] = deriveClassPda(admin, className)
  const txSig = await (program as any).methods
    .createClass(className, certUri)
    .accounts({
      admin,
      class: classPda,
      systemProgram: web3.SystemProgram.programId,
    })
    .rpc()
  return { txSig, classPda }
}

export async function ixRegisterBuilder(program: anchor.Program, builder: web3.Keypair, classPda: web3.PublicKey) {
  const [builderPda] = deriveBuilderPda(classPda, builder.publicKey)
  const txSig = await (program as any).methods
    .registerBuilder()
    .accounts({
      builder: builder.publicKey,
      class: classPda,
      builderAccount: builderPda,
      systemProgram: web3.SystemProgram.programId,
    })
    .signers([builder])
    .rpc()
  return { txSig, builderPda }
}

export async function ixApproveBuilder(
  program: anchor.Program,
  admin: web3.PublicKey,
  classPda: web3.PublicKey,
  builderPda: web3.PublicKey,
) {
  return (program as any).methods
    .approveBuilder()
    .accounts({ admin, class: classPda, builderAccount: builderPda })
    .rpc()
}

export async function ixMarkCompleted(
  program: anchor.Program,
  admin: web3.PublicKey,
  classPda: web3.PublicKey,
  builderPda: web3.PublicKey,
) {
  return (program as any).methods.markCompleted().accounts({ admin, class: classPda, builderAccount: builderPda }).rpc()
}

export async function ixMintCertificate(
  program: anchor.Program,
  builder: web3.Keypair,
  classPda: web3.PublicKey,
  builderPda: web3.PublicKey,
) {
  const [mintAuthorityPda] = deriveMintAuthorityPda(classPda, builder.publicKey)
  const provider = program.provider as anchor.AnchorProvider
  const conn = provider.connection
  const admin = provider.wallet.publicKey
  if (!admin) throw new Error('Admin wallet missing')

  // Create mint (authority = mintAuthorityPda)
  const mint = await createMint(conn, provider.wallet as any, mintAuthorityPda, null, 0)
  const builderAta = await getOrCreateAssociatedTokenAccount(conn, provider.wallet as any, mint, builder.publicKey)

  const txSig = await (program as any).methods
    .mintCertificate()
    .accounts({
      builder: builder.publicKey,
      class: classPda,
      builderAccount: builderPda,
      mint,
      builderTokenAccount: builderAta.address,
      mintAuthority: mintAuthorityPda,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([builder])
    .rpc()

  return { txSig, mint, builderAta: builderAta.address }
}
