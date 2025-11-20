import {
  Blockhash,
  createSolanaClient,
  createTransaction,
  generateKeyPairSigner,
  Instruction,
  isSolanaError,
  KeyPairSigner,
  signTransactionMessageWithSigners,
} from 'gill'
import {
  fetchAppFrontend,
  getCloseInstruction,
  getDecrementInstruction,
  getIncrementInstruction,
  getInitializeInstruction,
  getSetInstruction,
} from '../src'
import { loadKeypairSignerFromFile } from 'gill/node'

const { rpc, sendAndConfirmTransaction } = createSolanaClient({ urlOrMoniker: process.env.ANCHOR_PROVIDER_URL! })

describe('app/frontend', () => {
  let payer: KeyPairSigner
  let app/frontend: KeyPairSigner

  beforeAll(async () => {
    app/frontend = await generateKeyPairSigner()
    payer = await loadKeypairSignerFromFile(process.env.ANCHOR_WALLET!)
  })

  it('Initialize AppFrontend', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getInitializeInstruction({ payer: payer, app/frontend: app/frontend })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSER
    const currentAppFrontend = await fetchAppFrontend(rpc, app/frontend.address)
    expect(currentAppFrontend.data.count).toEqual(0)
  })

  it('Increment AppFrontend', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getIncrementInstruction({
      app/frontend: app/frontend.address,
    })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAppFrontend(rpc, app/frontend.address)
    expect(currentCount.data.count).toEqual(1)
  })

  it('Increment AppFrontend Again', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getIncrementInstruction({ app/frontend: app/frontend.address })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAppFrontend(rpc, app/frontend.address)
    expect(currentCount.data.count).toEqual(2)
  })

  it('Decrement AppFrontend', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getDecrementInstruction({
      app/frontend: app/frontend.address,
    })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAppFrontend(rpc, app/frontend.address)
    expect(currentCount.data.count).toEqual(1)
  })

  it('Set app/frontend value', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getSetInstruction({ app/frontend: app/frontend.address, value: 42 })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    const currentCount = await fetchAppFrontend(rpc, app/frontend.address)
    expect(currentCount.data.count).toEqual(42)
  })

  it('Set close the app/frontend account', async () => {
    // ARRANGE
    expect.assertions(1)
    const ix = getCloseInstruction({
      payer: payer,
      app/frontend: app/frontend.address,
    })

    // ACT
    await sendAndConfirm({ ix, payer })

    // ASSERT
    try {
      await fetchAppFrontend(rpc, app/frontend.address)
    } catch (e) {
      if (!isSolanaError(e)) {
        throw new Error(`Unexpected error: ${e}`)
      }
      expect(e.message).toEqual(`Account not found at address: ${app/frontend.address}`)
    }
  })
})

// Helper function to keep the tests DRY
let latestBlockhash: Awaited<ReturnType<typeof getLatestBlockhash>> | undefined
async function getLatestBlockhash(): Promise<Readonly<{ blockhash: Blockhash; lastValidBlockHeight: bigint }>> {
  if (latestBlockhash) {
    return latestBlockhash
  }
  return await rpc
    .getLatestBlockhash()
    .send()
    .then(({ value }) => value)
}
async function sendAndConfirm({ ix, payer }: { ix: Instruction; payer: KeyPairSigner }) {
  const tx = createTransaction({
    feePayer: payer,
    instructions: [ix],
    version: 'legacy',
    latestBlockhash: await getLatestBlockhash(),
  })
  const signedTransaction = await signTransactionMessageWithSigners(tx)
  return await sendAndConfirmTransaction(signedTransaction)
}
