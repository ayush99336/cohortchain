// Manual transaction builders for cohortchain - no Anchor Program dependency
import { web3 } from '@coral-xyz/anchor'

export const COHORTCHAIN_PROGRAM_ID = new web3.PublicKey('8ULBLj5eHpYVt7QJ8oXxTMtikJpTto1tVRmfQFcpeV5k')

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

// Instruction discriminators (first 8 bytes of sha256 hash of "global:instruction_name")
const DISCRIMINATORS = {
  createClass: Buffer.from([34, 138, 228, 149, 66, 39, 106, 183]),
  registerBuilder: Buffer.from([109, 199, 109, 36, 79, 239, 104, 173]),
  approveBuilder: Buffer.from([140, 157, 249, 27, 209, 65, 107, 136]),
  markCompleted: Buffer.from([116, 162, 164, 123, 84, 87, 130, 129]),
  mintCertificate: Buffer.from([53, 2, 104, 84, 51, 197, 179, 10]),
}

// Manual instruction: create_class
export async function ixCreateClass(
  connection: web3.Connection,
  admin: web3.PublicKey,
  className: string,
  certUri: string,
) {
  const [classPda] = deriveClassPda(admin, className)

  // Encode instruction data: discriminator + borsh-serialized args
  const classNameBytes = Buffer.from(className, 'utf8')
  const certUriBytes = Buffer.from(certUri, 'utf8')

  const data = Buffer.alloc(8 + 4 + classNameBytes.length + 4 + certUriBytes.length)
  let offset = 0

  // Write discriminator
  DISCRIMINATORS.createClass.copy(data, offset)
  offset += 8

  // Write className (u32 length + bytes)
  data.writeUInt32LE(classNameBytes.length, offset)
  offset += 4
  classNameBytes.copy(data, offset)
  offset += classNameBytes.length

  // Write certUri (u32 length + bytes)
  data.writeUInt32LE(certUriBytes.length, offset)
  offset += 4
  certUriBytes.copy(data, offset)

  const instruction = new web3.TransactionInstruction({
    keys: [
      { pubkey: admin, isSigner: true, isWritable: true },
      { pubkey: classPda, isSigner: false, isWritable: true },
      { pubkey: web3.SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    programId: COHORTCHAIN_PROGRAM_ID,
    data,
  })

  const transaction = new web3.Transaction().add(instruction)
  transaction.feePayer = admin
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

  return { transaction, classPda }
}

// Manual instruction: register_builder
export async function ixRegisterBuilder(
  connection: web3.Connection,
  builder: web3.PublicKey,
  classPda: web3.PublicKey,
) {
  const [builderPda] = deriveBuilderPda(classPda, builder)

  console.log('[DEBUG] registerBuilder discriminator:', Array.from(DISCRIMINATORS.registerBuilder))

  const instruction = new web3.TransactionInstruction({
    keys: [
      { pubkey: builder, isSigner: true, isWritable: true },
      { pubkey: classPda, isSigner: false, isWritable: true },
      { pubkey: builderPda, isSigner: false, isWritable: true },
      { pubkey: web3.SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    programId: COHORTCHAIN_PROGRAM_ID,
    data: DISCRIMINATORS.registerBuilder,
  })

  const transaction = new web3.Transaction().add(instruction)
  transaction.feePayer = builder
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

  return { transaction, builderPda }
}

// Manual instruction: approve_builder
export async function ixApproveBuilder(
  connection: web3.Connection,
  admin: web3.PublicKey,
  classPda: web3.PublicKey,
  builderPda: web3.PublicKey,
) {
  const instruction = new web3.TransactionInstruction({
    keys: [
      { pubkey: admin, isSigner: true, isWritable: true },
      { pubkey: classPda, isSigner: false, isWritable: true },
      { pubkey: builderPda, isSigner: false, isWritable: true },
    ],
    programId: COHORTCHAIN_PROGRAM_ID,
    data: DISCRIMINATORS.approveBuilder,
  })

  const transaction = new web3.Transaction().add(instruction)
  transaction.feePayer = admin
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

  return transaction
}

// Manual instruction: mark_completed
export async function ixMarkCompleted(
  connection: web3.Connection,
  admin: web3.PublicKey,
  classPda: web3.PublicKey,
  builderPda: web3.PublicKey,
) {
  const instruction = new web3.TransactionInstruction({
    keys: [
      { pubkey: admin, isSigner: true, isWritable: true },
      { pubkey: classPda, isSigner: false, isWritable: true },
      { pubkey: builderPda, isSigner: false, isWritable: true },
    ],
    programId: COHORTCHAIN_PROGRAM_ID,
    data: DISCRIMINATORS.markCompleted,
  })

  const transaction = new web3.Transaction().add(instruction)
  transaction.feePayer = admin
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

  return transaction
}

// Manual instruction: mint_certificate
export async function ixMintCertificate(
  connection: web3.Connection,
  builder: web3.PublicKey,
  classPda: web3.PublicKey,
  builderPda: web3.PublicKey,
  mint: web3.PublicKey,
  builderTokenAccount: web3.PublicKey,
) {
  const [mintAuthorityPda] = deriveMintAuthorityPda(classPda, builder)
  const TOKEN_PROGRAM_ID = new web3.PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')

  const instruction = new web3.TransactionInstruction({
    keys: [
      { pubkey: builder, isSigner: true, isWritable: true },
      { pubkey: classPda, isSigner: false, isWritable: false },
      { pubkey: builderPda, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: true },
      { pubkey: builderTokenAccount, isSigner: false, isWritable: true },
      { pubkey: mintAuthorityPda, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ],
    programId: COHORTCHAIN_PROGRAM_ID,
    data: DISCRIMINATORS.mintCertificate,
  })

  const transaction = new web3.Transaction().add(instruction)
  transaction.feePayer = builder
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash

  return { transaction, mint, builderAta: builderTokenAccount }
}
