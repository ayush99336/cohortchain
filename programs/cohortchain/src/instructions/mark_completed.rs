use anchor_lang::prelude::*;

use crate::errors::CohortError;
use crate::events::BuilderCompleted;
use crate::state::BuilderStatus;

use super::approve_builder::UpdateBuilderStatus;

pub fn handler(ctx: Context<UpdateBuilderStatus>) -> Result<()> {
    let builder_account = &mut ctx.accounts.builder_account;

    require!(
        builder_account.status == BuilderStatus::Approved,
        CohortError::InvalidStatusTransition
    );

    builder_account.status = BuilderStatus::Completed;

    emit!(BuilderCompleted {
        class: builder_account.class,
        builder: builder_account.builder,
    });

    Ok(())
}
