use anchor_lang::prelude::*;

declare_id!("DQajMDynfLy7XbHtDmT453hkjcdWV4psTZSNEpGbFbff");

#[program]
pub mod cohortchain {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
