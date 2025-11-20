use anchor_lang::prelude::*;

#[event]
pub struct BuilderRegistered {
    pub class: Pubkey,
    pub builder: Pubkey,
}

#[event]
pub struct BuilderApproved {
    pub class: Pubkey,
    pub builder: Pubkey,
}

#[event]
pub struct BuilderCompleted {
    pub class: Pubkey,
    pub builder: Pubkey,
}

#[event]
pub struct CertificateMinted {
    pub class: Pubkey,
    pub builder: Pubkey,
}
