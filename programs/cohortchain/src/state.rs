use anchor_lang::prelude::*;

#[account]
pub struct ClassAccount {
    pub admin_authority: Pubkey,
    pub class_name: String,
    pub certificate_metadata_uri: String,
    // bump is optional; you can keep it or remove it.
    pub bump: u8,
}

impl ClassAccount {
    pub const MAX_CLASS_NAME_LEN: usize = 64;
    pub const MAX_URI_LEN: usize = 200;

    pub const MAX_SIZE: usize = 32 + 4 + Self::MAX_CLASS_NAME_LEN + 4 + Self::MAX_URI_LEN + 1;
}

#[account]
pub struct BuilderAccount {
    pub builder: Pubkey,
    pub class: Pubkey,
    pub status: BuilderStatus,
    pub certificate_minted: bool,
    pub bump: u8,
}

impl BuilderAccount {
    pub const MAX_SIZE: usize = 32 + 32 + 1 + 1 + 1;
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum BuilderStatus {
    Pending,
    Approved,
    Completed,
}
