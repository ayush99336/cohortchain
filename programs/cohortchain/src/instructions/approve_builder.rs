use anchor_lang::prelude::*;

use crate::errors::CohortError;
use crate::events::BuilderApproved;
use crate::state::{BuilderAccount, BuilderStatus, ClassAccount};

#[derive(Accounts)]
pub struct UpdateBuilderStatus<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        constraint = class.admin_authority == admin.key()
            @ CohortError::UnauthorizedAdmin
    )]
    pub class: Account<'info, ClassAccount>,

    #[account(
        mut,
        constraint = builder_account.class == class.key()
            @ CohortError::BuilderNotInClass
    )]
    pub builder_account: Account<'info, BuilderAccount>,
}

pub fn handler(ctx: Context<UpdateBuilderStatus>) -> Result<()> {
    let builder_account = &mut ctx.accounts.builder_account;

    require!(
        builder_account.status == BuilderStatus::Pending,
        CohortError::InvalidStatusTransition
    );

    builder_account.status = BuilderStatus::Approved;

    emit!(BuilderApproved {
        class: builder_account.class,
        builder: builder_account.builder,
    });

    Ok(())
}
