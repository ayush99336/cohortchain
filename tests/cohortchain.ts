import * as anchor from "@coral-xyz/anchor";
import { Program, web3 } from "@coral-xyz/anchor";
import { Cohortchain } from "../target/types/cohortchain";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  getAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

describe("cohortchain", () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const connection = provider.connection;
  const program = anchor.workspace.cohortchain as Program<Cohortchain>;
  const admin = provider.wallet.payer; // local wallet as admin

  const CLASS_NAME = "Rust Cohort";
  const CERT_URI = "https://example.com/metadata.json";

  let classPda: web3.PublicKey;
  let builder: web3.Keypair;
  let builderPda: web3.PublicKey;

  before(async () => {
    [classPda] = web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("class"),
        admin.publicKey.toBuffer(),
        Buffer.from(CLASS_NAME),
      ],
      program.programId
    );
    builder = web3.Keypair.generate();
    const sig = await connection.requestAirdrop(
      builder.publicKey,
      web3.LAMPORTS_PER_SOL
    );
    await connection.confirmTransaction(sig, "confirmed");
  });

  it("create_class", async () => {
    const tx = await (program as any).methods
      .createClass(CLASS_NAME, CERT_URI)
      .accounts({
        admin: admin.publicKey,
        class: classPda,
        systemProgram: web3.SystemProgram.programId,
      } as any)
      .rpc();
    console.log("create_class tx", tx);
    const classAccount = await program.account.classAccount.fetch(classPda);
    if (classAccount.className !== CLASS_NAME)
      throw new Error("Class name mismatch");
  });

  it("register_builder", async () => {
    [builderPda] = web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("builder"),
        classPda.toBuffer(),
        builder.publicKey.toBuffer(),
      ],
      program.programId
    );
    const tx = await (program as any).methods
      .registerBuilder()
      .accounts({
        builder: builder.publicKey,
        class: classPda,
        builderAccount: builderPda,
        systemProgram: web3.SystemProgram.programId,
      } as any)
      .signers([builder])
      .rpc();
    console.log("register_builder tx", tx);
    const builderAcct = await program.account.builderAccount.fetch(builderPda);
    if (!builderAcct.builder.equals(builder.publicKey))
      throw new Error("Builder pubkey mismatch");
    const statusKey = Object.keys(builderAcct.status)[0];
    if (statusKey !== "Pending" && statusKey !== "pending")
      throw new Error("Expected Pending status");
  });

  it("approve_builder", async () => {
    const tx = await (program as any).methods
      .approveBuilder()
      .accounts({
        admin: admin.publicKey,
        class: classPda,
        builderAccount: builderPda,
      } as any)
      .rpc();
    console.log("approve_builder tx", tx);
    const builderAcct = await program.account.builderAccount.fetch(builderPda);
    const statusKey = Object.keys(builderAcct.status)[0];
    if (statusKey !== "Approved" && statusKey !== "approved")
      throw new Error("Expected Approved status");
  });

  it("mark_completed", async () => {
    const tx = await (program as any).methods
      .markCompleted()
      .accounts({
        admin: admin.publicKey,
        class: classPda,
        builderAccount: builderPda,
      } as any)
      .rpc();
    console.log("mark_completed tx", tx);
    const builderAcct = await program.account.builderAccount.fetch(builderPda);
    const statusKey = Object.keys(builderAcct.status)[0];
    if (statusKey !== "Completed" && statusKey !== "completed")
      throw new Error("Expected Completed status");
  });

  it("mint_certificate", async () => {
    const [mintAuthorityPda] = web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("mint_authority"),
        classPda.toBuffer(),
        builder.publicKey.toBuffer(),
      ],
      program.programId
    );

    const mint = await createMint(connection, admin, mintAuthorityPda, null, 0);
    const builderAta = await getOrCreateAssociatedTokenAccount(
      connection,
      admin,
      mint,
      builder.publicKey
    );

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
      .rpc();
    console.log("mint_certificate tx", tx);
    const builderAcct = await program.account.builderAccount.fetch(builderPda);
    if (!builderAcct.certificateMinted)
      throw new Error("certificate_minted should be true");
    const tokenAcctInfo = await getAccount(connection, builderAta.address);
    if (Number(tokenAcctInfo.amount) !== 1)
      throw new Error("Expected minted amount 1");
  });
});
