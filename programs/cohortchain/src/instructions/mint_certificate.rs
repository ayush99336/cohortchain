use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, MintTo, Token, TokenAccount};

use crate::errors::CohortError;
use crate::events::CertificateMinted;
use crate::state::{BuilderAccount, BuilderStatus, ClassAccount};

#[derive(Accounts)]
pub struct MintCertificate<'info> {
    /// Builder claiming their certificate.
    #[account(mut)]
    pub builder: Signer<'info>,

    /// Class the builder completed.
    #[account(
        mut,
        constraint = class.admin_authority != Pubkey::default()
            @ CohortError::InvalidClass
    )]
    pub class: Account<'info, ClassAccount>,

    /// BuilderAccount for (class, builder).
    #[account(
        mut,
        constraint = builder_account.builder == builder.key()
            @ CohortError::UnauthorizedBuilder,
        constraint = builder_account.class == class.key()
            @ CohortError::BuilderNotInClass
    )]
    pub builder_account: Account<'info, BuilderAccount>,

    /// Existing mint for this certificate (created off-chain / via SurfPool).
    #[account(mut)]
    pub mint: Account<'info, Mint>,

    /// Builder's token account for this mint (must already exist).
    #[account(
        mut,
        constraint = builder_token_account.mint == mint.key(),
        constraint = builder_token_account.owner == builder.key(),
    )]
    pub builder_token_account: Account<'info, TokenAccount>,

    /// PDA used as mint authority.
    ///
    /// Seeds: ["mint_authority", class, builder]
    /// This PDA MUST be set as `mint_authority` of `mint` when the mint is created.
    /// CHECK: PDA only used as signer; no data.
    #[account(
        seeds = [
            b"mint_authority",
            class.key().as_ref(),
            builder.key().as_ref()
        ],
        bump
    )]
    pub mint_authority: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<MintCertificate>) -> Result<()> {
    let builder_account = &mut ctx.accounts.builder_account;

    require!(
        builder_account.status == BuilderStatus::Completed,
        CohortError::NotCompleted
    );
    require!(
        !builder_account.certificate_minted,
        CohortError::CertificateAlreadyMinted
    );

    // ---- PDA signer seeds (Anchor 0.32 style) ----
    let bump = ctx.bumps.mint_authority;
    let class_key = ctx.accounts.class.key();
    let builder_key = ctx.accounts.builder.key();

    let seeds: &[&[u8]] = &[
        b"mint_authority",
        class_key.as_ref(),
        builder_key.as_ref(),
        &[bump],
    ];
    let signer_seeds: &[&[&[u8]]] = &[seeds];

    // ---- Mint exactly 1 token (NFT-like) to builder ATA ----
    token::mint_to(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            MintTo {
                mint: ctx.accounts.mint.to_account_info(),
                to: ctx.accounts.builder_token_account.to_account_info(),
                authority: ctx.accounts.mint_authority.to_account_info(),
            },
            signer_seeds,
        ),
        1,
    )?;

    builder_account.certificate_minted = true;

    emit!(CertificateMinted {
        class: builder_account.class,
        builder: builder_account.builder,
    });

    Ok(())
}
