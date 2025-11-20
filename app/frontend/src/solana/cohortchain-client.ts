import * as anchor from '@coral-xyz/anchor'
import { web3 } from '@coral-xyz/anchor'
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  getAccount,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token'
// Adjust paths if necessary depending on your Vite/tsconfig paths
import idl from '../../../../target/idl/cohortchain.json'
import type { Cohortchain } from '../../../../target/types/cohortchain'

const PROGRAM_ID = new web3.PublicKey('9zCoa1tULZXu1WbaMnvNtn7YpfjwWmJufLgHqjQgW8eu')

export function getCohortchainProgram(
  connection: web3.Connection,
  wallet: anchor.Wallet,
) {
  const provider = new anchor.AnchorProvider(connection, wallet, {
    commitment: 'confirmed',
  })
  anchor.setProvider(provider)
  // Cast to any to avoid strict IDL typing issues; we know this matches the Cohortchain IDL.
  return new anchor.Program(idl as any, PROGRAM_ID, provider) as any
}

export async function createClassFlow(args: {
  connection: web3.Connection
  wallet: anchor.Wallet
  className: string
  certUri: string
}) {
  const { connection, wallet, className, certUri } = args
  const program = getCohortchainProgram(connection, wallet)

  const [classPda] = web3.PublicKey.findProgramAddressSync(
    [Buffer.from('class'), wallet.publicKey.toBuffer(), Buffer.from(className)],
    PROGRAM_ID,
  )

  const tx = await (program as any).methods
    .createClass(className, certUri)
    .accounts({
      admin: wallet.publicKey,
      class: classPda,
      systemProgram: web3.SystemProgram.programId,
    } as any)
    .rpc()

  const classAccount = await program.account.classAccount.fetch(classPda)
  return { tx, classPda, classAccount }
}

export async function registerBuilderFlow(args: {
  connection: web3.Connection
  adminWallet: anchor.Wallet
  builder: web3.Keypair
  classPda: web3.PublicKey
}) {
  const { connection, adminWallet, builder, classPda } = args
  const program = getCohortchainProgram(connection, adminWallet)

  const [builderPda] = web3.PublicKey.findProgramAddressSync(
    [Buffer.from('builder'), classPda.toBuffer(), builder.publicKey.toBuffer()],
    PROGRAM_ID,
  )

  const tx = await (program as any).methods
    .registerBuilder()
    .accounts({
      builder: builder.publicKey,
      class: classPda,
      builderAccount: builderPda,
      systemProgram: web3.SystemProgram.programId,
    } as any)
    .signers([builder])
    .rpc()

  const builderAcct = await program.account.builderAccount.fetch(builderPda)
  return { tx, builderPda, builderAcct }
}

export async function approveBuilderFlow(args: {
  connection: web3.Connection
  adminWallet: anchor.Wallet
  classPda: web3.PublicKey
  builderPda: web3.PublicKey
}) {
  const { connection, adminWallet, classPda, builderPda } = args
  const program = getCohortchainProgram(connection, adminWallet)

  const tx = await (program as any).methods
    .approveBuilder()
    .accounts({
      admin: adminWallet.publicKey,
      class: classPda,
      builderAccount: builderPda,
    } as any)
    .rpc()

  const builderAcct = await program.account.builderAccount.fetch(builderPda)
  return { tx, builderAcct }
}

export async function markCompletedFlow(args: {
  connection: web3.Connection
  adminWallet: anchor.Wallet
  classPda: web3.PublicKey
  builderPda: web3.PublicKey
}) {
  const { connection, adminWallet, classPda, builderPda } = args
  const program = getCohortchainProgram(connection, adminWallet)

  const tx = await (program as any).methods
    .markCompleted()
    .accounts({
      admin: adminWallet.publicKey,
      class: classPda,
      builderAccount: builderPda,
    } as any)
    .rpc()

  const builderAcct = await program.account.builderAccount.fetch(builderPda)
  return { tx, builderAcct }
}

export async function mintCertificateFlow(args: {
  connection: web3.Connection
  adminWallet: anchor.Wallet
  builder: web3.Keypair
  classPda: web3.PublicKey
  builderPda: web3.PublicKey
}) {
  const { connection, adminWallet, builder, classPda, builderPda } = args
  const program = getCohortchainProgram(connection, adminWallet)

  const [mintAuthorityPda] = web3.PublicKey.findProgramAddressSync(
    [Buffer.from('mint_authority'), classPda.toBuffer(), builder.publicKey.toBuffer()],
    PROGRAM_ID,
  )

  const payer = (adminWallet as any).payer ?? adminWallet

  const mint = await createMint(
    connection,
    payer,
    mintAuthorityPda,
    null,
    0,
  )

  const builderAta = await getOrCreateAssociatedTokenAccount(
    connection,
    payer,
    mint,
    builder.publicKey,
  )

  const tx = await (program as any).methods
    .mintCertificate()
    .accounts({
      builder: builder.publicKey,
      class: classPda,
      builderAccount: builderPda,
      mint,
      builderTokenAccount: builderAta.address,
      mintAuthority: mintAuthorityPda,
      tokenProgram: TOKEN_PROGRAM_ID,
    } as any)
    .signers([builder])
    .rpc()

  const builderAcct = await program.account.builderAccount.fetch(builderPda)
  const tokenAcctInfo = await getAccount(connection, builderAta.address)
  return { tx, builderAcct, tokenAcctInfo }
}
