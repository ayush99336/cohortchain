import * as anchor from "@coral-xyz/anchor";
import { Program, web3 } from "@coral-xyz/anchor";
import { Cohortchain } from "../target/types/cohortchain";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { expect } from "chai";

describe("cohortchain negative", () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const connection = provider.connection;
  const program = anchor.workspace.cohortchain as Program<Cohortchain>;
  const admin = provider.wallet.payer; // admin authority

  const CLASS_NAME = "Neg Cohort";
  const CERT_URI = "https://example.com/neg.json";

  let classPda: web3.PublicKey;
  let builder: web3.Keypair;
  let builderPda: web3.PublicKey;
  let mintAuthorityPda: web3.PublicKey;
  let mint: web3.PublicKey;
  let builderAta: any;

  before(async () => {
    // Derive PDAs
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

    // create_class
    await (program as any).methods
      .createClass(CLASS_NAME, CERT_URI)
      .accounts({
        admin: admin.publicKey,
        class: classPda,
        systemProgram: web3.SystemProgram.programId,
      } as any)
      .rpc();

    // register_builder (first time succeeds)
    [builderPda] = web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("builder"),
        classPda.toBuffer(),
        builder.publicKey.toBuffer(),
      ],
      program.programId
    );

    await (program as any).methods
      .registerBuilder()
      .accounts({
        builder: builder.publicKey,
        class: classPda,
        builderAccount: builderPda,
        systemProgram: web3.SystemProgram.programId,
      } as any)
      .signers([builder])
      .rpc();

    // Derive mint authority PDA and set up mint + ATA for later tests
    [mintAuthorityPda] = web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("mint_authority"),
        classPda.toBuffer(),
        builder.publicKey.toBuffer(),
      ],
      program.programId
    );

    mint = await createMint(connection, admin, mintAuthorityPda, null, 0);
    builderAta = await getOrCreateAssociatedTokenAccount(
      connection,
      admin,
      mint,
      builder.publicKey
    );
  });

  it("Unauthorized Update: approve_builder by non-admin fails", async () => {
    try {
      await (program as any).methods
        .approveBuilder()
        .accounts({
          admin: builder.publicKey, // WRONG signer (not class admin)
          class: classPda,
          builderAccount: builderPda,
        } as any)
        .signers([builder])
        .rpc();
      throw new Error("Expected failure but transaction succeeded");
    } catch (err: any) {
      const msg = err.toString();
      expect(msg).to.match(/6003|UnauthorizedAdmin/i);
    }
  });

  it("Double Registration: second register_builder fails", async () => {
    try {
      await (program as any).methods
        .registerBuilder()
        .accounts({
          builder: builder.publicKey,
          class: classPda,
          builderAccount: builderPda,
          systemProgram: web3.SystemProgram.programId,
        } as any)
        .signers([builder])
        .rpc();
      throw new Error("Expected failure but second registration succeeded");
    } catch (err: any) {
      const msg = err.toString();
      expect(msg).to.match(
        /already in use|initialized|AccountAlreadyInitialized/i
      );
    }
  });

  it("Premature Mint: mint before completion fails", async () => {
    try {
      await (program as any).methods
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
      throw new Error("Expected NotCompleted failure but mint succeeded");
    } catch (err: any) {
      const msg = err.toString();
      expect(msg).to.match(/6006|NotCompleted/i);
    }
  });

  it("Double Mint: second mint after success fails", async () => {
    // Progress builder to Completed
    await (program as any).methods
      .approveBuilder()
      .accounts({
        admin: admin.publicKey,
        class: classPda,
        builderAccount: builderPda,
      } as any)
      .rpc();
    await (program as any).methods
      .markCompleted()
      .accounts({
        admin: admin.publicKey,
        class: classPda,
        builderAccount: builderPda,
      } as any)
      .rpc();

    // First mint succeeds
    await (program as any).methods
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

    // Second mint should fail with CertificateAlreadyMinted
    try {
      await (program as any).methods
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
      throw new Error(
        "Expected CertificateAlreadyMinted failure but second mint succeeded"
      );
    } catch (err: any) {
      const msg = err.toString();
      expect(msg).to.match(/6007|CertificateAlreadyMinted/i);
    }
  });
});
