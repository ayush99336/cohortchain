import { useState } from 'react'
import { WalletDropdown } from '@/components/wallet-dropdown'
import { AppHero } from '@/components/app-hero'
import { useSolana } from '@/components/solana/use-solana'
import {
  ixCreateClass,
  ixRegisterBuilder,
  ixApproveBuilder,
  ixMarkCompleted,
  ixMintCertificate,
  COHORTCHAIN_PROGRAM_ID,
} from '@/solana/cohortchain-manual'
import { web3 } from '@coral-xyz/anchor'
import { createMint, getOrCreateAssociatedTokenAccount } from '@solana/spl-token'
import * as borsh from '@coral-xyz/borsh'

type ClassInfo = {
  address: string
  admin: string
  className: string
  certificateUri: string
  builderCount: number
}

// Borsh schema for Class account (matches Rust struct)
const classSchema = borsh.struct([
  borsh.publicKey('admin'),
  borsh.str('className'),
  borsh.str('certificateUri'),
  borsh.u8('bump'),
])

export default function CohortchainFeature() {
  const { account } = useSolana()
  const walletPubkey = account?.address ? new web3.PublicKey(account.address) : undefined
  const [activeTab, setActiveTab] = useState<'admin' | 'builder'>('builder')
  const [className, setClassName] = useState('Rust Cohort 2024')
  const [certUri, setCertUri] = useState('https://arweave.net/your-metadata-here')
  const [classPda, setClassPda] = useState<web3.PublicKey | null>(null)
  const [builderKeypair, setBuilderKeypair] = useState<web3.Keypair | null>(null)
  const [builderPda, setBuilderPda] = useState<web3.PublicKey | null>(null)
  const [status, setStatus] = useState<string>('Idle')
  const [logs, setLogs] = useState<string[]>([])
  const [availableClasses, setAvailableClasses] = useState<ClassInfo[]>([])
  const [loadingClasses, setLoadingClasses] = useState(false)
  const [selectedClassForRegister, setSelectedClassForRegister] = useState<web3.PublicKey | null>(null)
  const [myClasses, setMyClasses] = useState<ClassInfo[]>([])
  const [selectedAdminClass, setSelectedAdminClass] = useState<ClassInfo | null>(null)

  function log(line: string) {
    console.log('[Cohortchain]', line)
    setLogs((l) => [line, ...l])
  }

  // Get connection instance with Helius RPC (higher rate limits)
  function getConnection() {
    return new web3.Connection(
      'https://devnet.helius-rpc.com/?api-key=19e8e7a6-48a7-405a-95d6-27123b062c3d',
      'confirmed',
    )
  }

  // Fetch all classes from the program
  async function fetchAllClasses() {
    if (loadingClasses) {
      log('⏳ Already fetching classes, skipping duplicate request')
      return
    }

    setLoadingClasses(true)
    try {
      const connection = getConnection()
      log('Fetching classes from program...')
      const accounts = await connection.getProgramAccounts(COHORTCHAIN_PROGRAM_ID, {
        filters: [
          {
            dataSize: 313, // Class account size: 8 (discriminator) + 32 (pubkey) + 4+64 (name) + 4+200 (uri) + 1 (bump)
          },
        ],
      })

      const classes: ClassInfo[] = []
      for (const { pubkey, account: acc } of accounts) {
        try {
          // Skip the 8-byte discriminator
          const data = acc.data.slice(8)
          const decoded = classSchema.decode(data)

          // Query builder accounts for this class to get the count
          let builderCount = 0
          try {
            const builderAccounts = await connection.getProgramAccounts(COHORTCHAIN_PROGRAM_ID, {
              filters: [
                {
                  dataSize: 75, // BuilderAccount size: 8 (discriminator) + 32 (builder) + 32 (class) + 1 (status) + 1 (certificate_minted) + 1 (bump) = 75
                },
                {
                  memcmp: {
                    offset: 40, // 8 (discriminator) + 32 (builder pubkey)
                    bytes: pubkey.toBase58(), // Filter by class pubkey
                  },
                },
              ],
            })
            builderCount = builderAccounts.length
          } catch (e) {
            console.error('Failed to fetch builder count for class:', pubkey.toBase58(), e)
          }

          classes.push({
            address: pubkey.toBase58(),
            admin: decoded.admin.toBase58(),
            className: decoded.className,
            certificateUri: decoded.certificateUri,
            builderCount,
          })
        } catch (e) {
          console.error('Failed to parse class account:', e)
        }
      }

      setAvailableClasses(classes)
      log(`Found ${classes.length} class(es)`)
    } catch (e: any) {
      log(`Error fetching classes: ${e.message}`)
    } finally {
      setLoadingClasses(false)
    }
  }

  // Fetch classes created by the current admin
  async function fetchMyClasses() {
    if (!walletPubkey) {
      log('⚠️ Wallet not connected')
      return
    }

    if (loadingClasses) {
      log('⏳ Already fetching classes, skipping duplicate request')
      return
    }

    setLoadingClasses(true)
    try {
      const connection = getConnection()
      log('Fetching your classes...')
      const accounts = await connection.getProgramAccounts(COHORTCHAIN_PROGRAM_ID, {
        filters: [
          {
            dataSize: 313,
          },
          {
            memcmp: {
              offset: 8, // After discriminator
              bytes: walletPubkey.toBase58(),
            },
          },
        ],
      })

      const classes: ClassInfo[] = []
      for (const { pubkey, account: acc } of accounts) {
        try {
          const data = acc.data.slice(8)
          const decoded = classSchema.decode(data)

          // Query builder accounts for this class
          let builderCount = 0
          try {
            const builderAccounts = await connection.getProgramAccounts(COHORTCHAIN_PROGRAM_ID, {
              filters: [
                {
                  dataSize: 75,
                },
                {
                  memcmp: {
                    offset: 40,
                    bytes: pubkey.toBase58(),
                  },
                },
              ],
            })
            builderCount = builderAccounts.length
          } catch (e) {
            console.error('Failed to fetch builder count:', e)
          }

          classes.push({
            address: pubkey.toBase58(),
            admin: decoded.admin.toBase58(),
            className: decoded.className,
            certificateUri: decoded.certificateUri,
            builderCount,
          })
        } catch (e) {
          console.error('Failed to parse class account:', e)
        }
      }

      setMyClasses(classes)
      log(`Found ${classes.length} of your class(es)`)
    } catch (e: any) {
      log(`Error fetching your classes: ${e.message}`)
    } finally {
      setLoadingClasses(false)
    }
  }

  // Select a class to interact with
  function selectClass(classAddress: string) {
    const pubkey = new web3.PublicKey(classAddress)
    setSelectedClassForRegister(pubkey)
    log(`Selected class: ${classAddress}`)
  }

  // Sign and send a transaction using wallet adapter pattern
  async function signAndSend(transaction: web3.Transaction, additionalSigners?: web3.Keypair[]) {
    if (!account || !walletPubkey) {
      throw new Error('Wallet not connected')
    }

    // Get the wallet adapter from window (injected by wallet extensions)
    const wallet = (window as any).solana
    if (!wallet || !wallet.signTransaction) {
      throw new Error('Wallet does not support transaction signing')
    }

    const connection = getConnection()

    // ALWAYS get a fresh blockhash right before signing to avoid expiration
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('finalized')
    transaction.recentBlockhash = blockhash
    transaction.lastValidBlockHeight = lastValidBlockHeight
    transaction.feePayer = walletPubkey

    console.log('[signAndSend] Fresh blockhash:', blockhash)
    console.log('[signAndSend] lastValidBlockHeight:', lastValidBlockHeight)

    // Sign with additional signers first (e.g., builder keypair)
    if (additionalSigners && additionalSigners.length > 0) {
      transaction.partialSign(...additionalSigners)
      console.log('[signAndSend] Signed with', additionalSigners.length, 'additional signer(s)')
    }

    // Then sign with wallet
    const signedTx = await wallet.signTransaction(transaction)

    // Send with skipPreflight for better error messages
    const signature = await connection.sendRawTransaction(signedTx.serialize(), {
      skipPreflight: false,
      maxRetries: 3,
    })

    console.log('[signAndSend] Transaction sent:', signature)

    // Use the blockhash from the transaction for confirmation
    await connection.confirmTransaction(
      {
        signature,
        blockhash: transaction.recentBlockhash!,
        lastValidBlockHeight: transaction.lastValidBlockHeight!,
      },
      'finalized',
    )
    return signature
  }

  async function handleCreateClass() {
    if (!walletPubkey) return log('❌ Wallet not connected')
    if (!className.trim()) return log('❌ Class name is required')
    if (!certUri.trim()) return log('❌ Certificate URI is required')

    try {
      log('🔨 Building create class transaction...')
      const connection = getConnection()
      const { transaction, classPda: pda } = await ixCreateClass(connection, walletPubkey, className, certUri)
      log(`ℹ️ Class will be created at: ${pda.toBase58()}`)
      log('✍️ Please approve transaction in your wallet (you have ~60 seconds)...')
      const signature = await signAndSend(transaction)
      setClassPda(pda)
      log(`✅ Class created!`)
      log(`   PDA: ${pda.toBase58()}`)
      log(`   Tx: ${signature}`)
      log(`   Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`)
      setStatus('ClassCreated')

      // Refresh the class list
      setTimeout(() => fetchAllClasses(), 1000)
    } catch (e: any) {
      console.error('Full error:', e)
      if (e.message.includes('already in use')) {
        log(`❌ Class "${className}" already exists! Use a different name.`)
      } else if (e.message.includes('block height exceeded') || e.message.includes('expired')) {
        log(`❌ Transaction expired. Please try again and approve faster.`)
      } else {
        log(`❌ Create class error: ${e.message}`)
      }
    }
  }

  async function handleRegisterBuilder() {
    const targetClass = selectedClassForRegister || classPda
    if (!targetClass) return log('❌ Select a class first')
    if (!walletPubkey) return log('❌ Wallet not connected')

    const kp = web3.Keypair.generate()
    setBuilderKeypair(kp)
    try {
      log('🔨 Building register builder transaction...')
      const connection = getConnection()

      // Step 1: Transfer SOL to builder keypair to cover rent (0.003 SOL for safety)
      const transferIx = web3.SystemProgram.transfer({
        fromPubkey: walletPubkey,
        toPubkey: kp.publicKey,
        lamports: 3_000_000, // 0.003 SOL
      })

      // Step 2: Create the register builder instruction
      const { transaction: registerTx, builderPda: bpda } = await ixRegisterBuilder(
        connection,
        kp.publicKey,
        targetClass,
      )

      // Combine both instructions into one transaction
      const transaction = new web3.Transaction().add(transferIx).add(...registerTx.instructions)

      log('✍️ Please approve transaction in your wallet (you have ~60 seconds)...')

      // Sign and send - pass builder keypair as additional signer
      // signAndSend will get fresh blockhash and sign with both builder and wallet
      const signature = await signAndSend(transaction, [kp])

      setBuilderPda(bpda)
      setClassPda(targetClass) // Set the class PDA for further actions
      log(`✅ Builder registered!`)
      log(`   Builder PDA: ${bpda.toBase58()}`)
      log(`   Builder Pubkey: ${kp.publicKey.toBase58()}`)
      log(`   Tx: ${signature}`)
      log(`   Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`)
      setStatus('BuilderPending')
    } catch (e: any) {
      if (e.message.includes('block height exceeded') || e.message.includes('expired')) {
        log(`❌ Transaction expired. Please try again and approve faster.`)
      } else if (e.message.includes('already in use')) {
        log(`❌ Builder already registered for this class.`)
      } else {
        log(`❌ Register builder error: ${e.message}`)
      }
    }
  }

  async function handleApprove() {
    if (!classPda || !builderPda) return log('❌ Register builder first')
    if (!walletPubkey) return log('❌ Admin wallet missing')
    try {
      log('🔨 Building approve builder transaction...')
      const connection = getConnection()
      const transaction = await ixApproveBuilder(connection, walletPubkey, classPda, builderPda)
      log('✍️ Signing and sending transaction...')
      const signature = await signAndSend(transaction)
      log(`✅ Builder approved!`)
      log(`   Tx: ${signature}`)
      setStatus('BuilderApproved')
    } catch (e: any) {
      log(`❌ Approve error: ${e.message}`)
    }
  }

  async function handleComplete() {
    if (!classPda || !builderPda) return log('❌ Register builder first')
    if (!walletPubkey) return log('❌ Admin wallet missing')
    try {
      log('🔨 Building mark completed transaction...')
      const connection = getConnection()
      const transaction = await ixMarkCompleted(connection, walletPubkey, classPda, builderPda)
      log('✍️ Signing and sending transaction...')
      const signature = await signAndSend(transaction)
      log(`✅ Builder marked completed!`)
      log(`   Tx: ${signature}`)
      setStatus('BuilderCompleted')
    } catch (e: any) {
      log(`❌ Complete error: ${e.message}`)
    }
  }

  async function handleMint() {
    if (!classPda || !builderPda || !builderKeypair) return log('❌ Need completed builder')
    if (!walletPubkey) return log('❌ Wallet not connected')
    try {
      log('🔨 Funding builder for mint creation...')
      const connection = getConnection()

      // Transfer SOL to builder to cover mint and token account creation (0.005 SOL)
      const fundingTx = new web3.Transaction().add(
        web3.SystemProgram.transfer({
          fromPubkey: walletPubkey,
          toPubkey: builderKeypair.publicKey,
          lamports: 5_000_000, // 0.005 SOL
        }),
      )
      fundingTx.feePayer = walletPubkey
      await signAndSend(fundingTx)
      log('✅ Builder funded')

      log('🔨 Creating mint and token accounts...')
      // Create mint with builder as payer
      const mint = await createMint(
        connection,
        builderKeypair,
        builderKeypair.publicKey,
        builderKeypair.publicKey,
        0, // NFT decimals = 0
      )
      log(`✅ Mint created: ${mint.toBase58()}`)

      // Get or create builder's token account
      const builderAta = await getOrCreateAssociatedTokenAccount(
        connection,
        builderKeypair,
        mint,
        builderKeypair.publicKey,
      )
      log(`✅ Builder ATA: ${builderAta.address.toBase58()}`)

      log('🔨 Building mint certificate transaction...')
      const { transaction } = await ixMintCertificate(
        connection,
        builderKeypair.publicKey,
        classPda,
        builderPda,
        mint,
        builderAta.address,
      )

      // Change feePayer to the connected wallet (admin pays fees)
      transaction.feePayer = walletPubkey

      log('✍️ Signing with builder keypair and wallet...')
      const signature = await signAndSend(transaction, [builderKeypair])
      log(`✅ Certificate minted!`)
      log(`   Tx: ${signature}`)
      log(`   View on Solana Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`)
      setStatus('CertificateMinted')
    } catch (e: any) {
      console.error('Mint error:', e)
      log(`❌ Mint error: ${e.message}`)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto p-6">
        <AppHero title="🎓 CohortChain" subtitle="Decentralized cohort management with NFT certificates on Solana">
          <WalletDropdown />
        </AppHero>

        {/* Tab Navigation */}
        <div className="my-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab('builder')}
              className={`flex-1 px-6 py-4 font-semibold transition-all ${
                activeTab === 'builder'
                  ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                  : 'text-gray-600 hover:text-gray-800 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
              }`}
            >
              🎓 Browse & Join Classes
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex-1 px-6 py-4 font-semibold transition-all ${
                activeTab === 'admin'
                  ? 'border-b-2 border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20'
                  : 'text-gray-600 hover:text-gray-800 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
              }`}
            >
              👨‍💼 Admin Panel
            </button>
          </div>
        </div>

        {/* Builder View */}
        {activeTab === 'builder' && (
          <div className="space-y-6">
            {/* Browse Classes Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-white">📚 Available Classes</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Browse and register for available cohort classes
                  </p>
                </div>
                <button
                  onClick={fetchAllClasses}
                  disabled={loadingClasses}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                >
                  <span>{loadingClasses ? '⏳' : '🔄'}</span>
                  {loadingClasses ? 'Loading...' : 'Refresh Classes'}
                </button>
              </div>

              {availableClasses.length === 0 ? (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  <p className="text-lg mb-2">No classes available yet</p>
                  <p className="text-sm">Click "Refresh Classes" or create one in the Admin Panel</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableClasses.map((cls) => (
                    <div
                      key={cls.address}
                      className="p-5 border-2 border-gray-200 dark:border-gray-700 rounded-lg bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 hover:shadow-lg transition-all hover:border-blue-300 dark:hover:border-blue-600"
                    >
                      <h4 className="font-bold text-lg mb-2 text-gray-800 dark:text-white">{cls.className}</h4>
                      <div className="space-y-2 mb-4">
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono break-all">
                          📍 {cls.address.slice(0, 12)}...{cls.address.slice(-12)}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          👥 {cls.builderCount} builder{cls.builderCount !== 1 ? 's' : ''} enrolled
                        </p>
                      </div>
                      <button
                        onClick={() => selectClass(cls.address)}
                        disabled={selectedClassForRegister?.toBase58() === cls.address}
                        className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-green-500 disabled:cursor-not-allowed transition-all font-semibold"
                      >
                        {selectedClassForRegister?.toBase58() === cls.address ? '✓ Selected' : 'Select Class'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Registration Section */}
            {selectedClassForRegister && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">✍️ Register for Class</h3>
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4 mb-4">
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-mono break-all">
                    <strong>Selected Class:</strong> {selectedClassForRegister.toBase58()}
                  </p>
                </div>
                <button
                  onClick={handleRegisterBuilder}
                  disabled={!!builderPda}
                  className="px-6 py-3 bg-green-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-600 transition-all font-semibold"
                >
                  {builderPda ? '✓ Already Registered' : '📝 Register as Builder'}
                </button>

                {builderPda && (
                  <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
                    <h4 className="font-semibold text-green-800 dark:text-green-300 mb-2">Registration Status</h4>
                    <div className="space-y-2 text-sm">
                      <p className="dark:text-gray-300">
                        <strong>Builder PDA:</strong> <span className="font-mono">{builderPda.toBase58()}</span>
                      </p>
                      <p className="dark:text-gray-300">
                        <strong>Status:</strong> <span className="font-semibold">{status}</span>
                      </p>
                    </div>
                    {(status === 'BuilderCompleted' || status === 'CertificateMinted') && (
                      <button
                        onClick={handleMint}
                        disabled={status === 'CertificateMinted'}
                        className="mt-4 px-6 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 disabled:opacity-50 transition-all font-semibold"
                      >
                        {status === 'CertificateMinted' ? '✓ Certificate Minted' : '🎖️ Mint Your Certificate NFT'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Admin View */}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            {/* Admin Dashboard Overview */}
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">👨‍💼 Admin Dashboard</h2>
                  <p className="text-purple-100">Manage your cohort classes and student registrations</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold">{myClasses.length}</div>
                  <div className="text-sm text-purple-100">Total Classes</div>
                </div>
              </div>
            </div>

            {/* My Classes Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-purple-700 dark:text-purple-300">📚 My Classes</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    View and manage all classes you've created
                  </p>
                </div>
                <button
                  onClick={fetchMyClasses}
                  disabled={loadingClasses || !walletPubkey}
                  className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                >
                  <span>{loadingClasses ? '⏳' : '🔄'}</span>
                  {loadingClasses ? 'Loading...' : 'Refresh'}
                </button>
              </div>

              {!walletPubkey ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p className="text-lg">Please connect your wallet to view your classes</p>
                </div>
              ) : myClasses.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p className="text-lg mb-2">No classes created yet</p>
                  <p className="text-sm">Create your first class below to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myClasses.map((cls) => (
                    <div
                      key={cls.address}
                      className={`p-5 border-2 rounded-lg transition-all cursor-pointer ${
                        selectedAdminClass?.address === cls.address
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-purple-300 dark:hover:border-purple-600'
                      }`}
                      onClick={() => setSelectedAdminClass(cls)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-bold text-lg mb-2 text-gray-800 dark:text-white">{cls.className}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            <div>
                              <span className="text-gray-600 dark:text-gray-400">📍 Address: </span>
                              <span className="font-mono text-xs text-gray-700 dark:text-gray-300">
                                {cls.address.slice(0, 8)}...{cls.address.slice(-8)}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-600 dark:text-gray-400">👥 Enrolled: </span>
                              <span className="font-semibold text-purple-600 dark:text-purple-400">
                                {cls.builderCount} builder{cls.builderCount !== 1 ? 's' : ''}
                              </span>
                            </div>
                            <div className="md:col-span-2">
                              <span className="text-gray-600 dark:text-gray-400">🔗 Certificate URI: </span>
                              <span className="font-mono text-xs text-gray-700 dark:text-gray-300 break-all">
                                {cls.certificateUri.slice(0, 50)}
                                {cls.certificateUri.length > 50 ? '...' : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="ml-4">
                          {selectedAdminClass?.address === cls.address && (
                            <span className="inline-block px-3 py-1 bg-purple-500 text-white text-xs rounded-full">
                              Selected
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Create Class Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-purple-700 dark:text-purple-300 mb-4">➕ Create New Class</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block mb-2 font-semibold text-gray-700 dark:text-gray-300">Class Name</label>
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="e.g., Rust Cohort 2024"
                    className="w-full border-2 border-gray-300 dark:border-gray-600 p-3 rounded-lg dark:bg-gray-700 dark:text-white focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block mb-2 font-semibold text-gray-700 dark:text-gray-300">
                    Certificate Metadata URI
                  </label>
                  <input
                    type="text"
                    value={certUri}
                    onChange={(e) => setCertUri(e.target.value)}
                    placeholder="https://arweave.net/..."
                    className="w-full border-2 border-gray-300 dark:border-gray-600 p-3 rounded-lg dark:bg-gray-700 dark:text-white focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                onClick={handleCreateClass}
                disabled={!walletPubkey}
                className="px-6 py-3 bg-purple-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-purple-600 transition-all font-semibold"
              >
                🚀 Create Class
              </button>

              {classPda && (
                <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
                  <p className="text-sm text-green-800 dark:text-green-300 mb-2">
                    ✅ <strong>Class created successfully!</strong>
                  </p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-mono break-all">
                    <strong>Class PDA:</strong> {classPda.toBase58()}
                  </p>
                  <button
                    onClick={() => {
                      setClassPda(null)
                      fetchMyClasses()
                    }}
                    className="mt-3 px-4 py-2 bg-purple-500 text-white text-sm rounded-lg hover:bg-purple-600 transition-all"
                  >
                    Create Another Class
                  </button>
                </div>
              )}
            </div>

            {/* Manage Builders Section */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <h3 className="text-xl font-bold text-purple-700 dark:text-purple-300 mb-4">🛠️ Manage Builders</h3>

              <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  <strong>Current Status:</strong>{' '}
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">{status}</span>
                </p>
                {builderPda && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 font-mono break-all">
                    <strong>Builder PDA:</strong> {builderPda.toBase58()}
                  </p>
                )}
                {builderKeypair && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 font-mono break-all mt-2">
                    <strong>Builder Pubkey:</strong> {builderKeypair.publicKey.toBase58()}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleRegisterBuilder}
                  disabled={!classPda || !!builderPda}
                  className="px-5 py-3 bg-green-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-600 transition-all font-semibold"
                >
                  {builderPda ? '✓ Builder Registered' : '1. Register Test Builder'}
                </button>

                <button
                  onClick={handleApprove}
                  disabled={
                    !builderPda ||
                    status === 'BuilderApproved' ||
                    status === 'BuilderCompleted' ||
                    status === 'CertificateMinted'
                  }
                  className="px-5 py-3 bg-blue-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 transition-all font-semibold"
                >
                  {status === 'BuilderApproved' || status === 'BuilderCompleted' || status === 'CertificateMinted'
                    ? '✓ Builder Approved'
                    : '2. Approve Builder'}
                </button>

                <button
                  onClick={handleComplete}
                  disabled={status !== 'BuilderApproved'}
                  className="px-5 py-3 bg-yellow-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-yellow-600 transition-all font-semibold"
                >
                  {status === 'BuilderCompleted' || status === 'CertificateMinted'
                    ? '✓ Marked Completed'
                    : '3. Mark Completed'}
                </button>

                <button
                  onClick={handleMint}
                  disabled={status !== 'BuilderCompleted'}
                  className="px-5 py-3 bg-red-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-600 transition-all font-semibold"
                >
                  {status === 'CertificateMinted' ? '✓ Certificate Minted' : '4. Mint Certificate'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Logs Panel - Always Visible */}
        <div className="bg-gray-900 rounded-lg shadow-md p-6 mt-6">
          <h3 className="text-lg font-semibold mb-4 text-green-400 flex items-center gap-2">
            <span>📜</span> Transaction Logs
          </h3>
          <div className="bg-black text-green-400 p-4 rounded font-mono text-sm max-h-96 overflow-y-auto border border-green-500/30">
            {logs.length === 0 ? (
              <div className="text-gray-500 italic">No activity yet. Connect your wallet and start creating!</div>
            ) : (
              logs.map((line, i) => (
                <div key={i} className="py-1 hover:bg-green-900/20 px-2 -mx-2 rounded">
                  {line}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
