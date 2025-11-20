use anchor_lang::prelude::*;

use crate::errors::CohortError;
use crate::state::ClassAccount;

#[derive(Accounts)]
#[instruction(class_name: String, certificate_metadata_uri: String)]
pub struct CreateClass<'info> {
    /// Admin who owns this class.
    #[account(mut)]
    pub admin: Signer<'info>,

    /// PDA representing this class.
    #[account(
        init,
        payer = admin,
        space = 8 + ClassAccount::MAX_SIZE,
        seeds = [
            b"class",
            admin.key().as_ref(),
            class_name.as_bytes()
        ],
        bump
    )]
    pub class: Account<'info, ClassAccount>,

    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<CreateClass>,
    class_name: String,
    certificate_metadata_uri: String,
) -> Result<()> {
    require!(
        class_name.len() <= ClassAccount::MAX_CLASS_NAME_LEN,
        CohortError::ClassNameTooLong
    );
    require!(
        certificate_metadata_uri.len() <= ClassAccount::MAX_URI_LEN,
        CohortError::MetadataUriTooLong
    );

    let class = &mut ctx.accounts.class;
    class.admin_authority = ctx.accounts.admin.key();
    class.class_name = class_name;
    class.certificate_metadata_uri = certificate_metadata_uri;

    // You *can* store the bump if you like (optional):
    // class.bump = ctx.bumps.class;

    Ok(())
}
