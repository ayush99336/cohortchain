use anchor_lang::prelude::*;

use crate::errors::CohortError;
use crate::events::BuilderRegistered;
use crate::state::{BuilderAccount, BuilderStatus, ClassAccount};

#[derive(Accounts)]
pub struct RegisterBuilder<'info> {
    /// Builder enrolling in the class.
    #[account(mut)]
    pub builder: Signer<'info>,

    /// Class being joined.
    #[account(
        mut,
        constraint = class.admin_authority != Pubkey::default()
            @ CohortError::InvalidClass
    )]
    pub class: Account<'info, ClassAccount>,

    /// Unique builder enrollment PDA for (class, builder).
    #[account(
        init,
        payer = builder,
        space = 8 + BuilderAccount::MAX_SIZE,
        seeds = [
            b"builder",
            class.key().as_ref(),
            builder.key().as_ref()
        ],
        bump
    )]
    pub builder_account: Account<'info, BuilderAccount>,

    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<RegisterBuilder>) -> Result<()> {
    let builder_account = &mut ctx.accounts.builder_account;

    builder_account.builder = ctx.accounts.builder.key();
    builder_account.class = ctx.accounts.class.key();
    builder_account.status = BuilderStatus::Pending;
    builder_account.certificate_minted = false;
    // builder_account.bump = ctx.bumps.builder_account; // optional

    emit!(BuilderRegistered {
        class: builder_account.class,
        builder: builder_account.builder,
    });

    Ok(())
}
