use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("8ULBLj5eHpYVt7QJ8oXxTMtikJpTto1tVRmfQFcpeV5k");

#[program]
pub mod cohortchain {
    use super::*;

    pub fn create_class(
        ctx: Context<CreateClass>,
        class_name: String,
        certificate_metadata_uri: String,
    ) -> Result<()> {
        create_class::handler(ctx, class_name, certificate_metadata_uri)
    }

    pub fn register_builder(ctx: Context<RegisterBuilder>) -> Result<()> {
        register_builder::handler(ctx)
    }

    pub fn approve_builder(ctx: Context<UpdateBuilderStatus>) -> Result<()> {
        approve_builder::handler(ctx)
    }

    pub fn mark_completed(ctx: Context<UpdateBuilderStatus>) -> Result<()> {
        mark_completed::handler(ctx)
    }

    pub fn mint_certificate(ctx: Context<MintCertificate>) -> Result<()> {
        mint_certificate::handler(ctx)
    }
}
