use anchor_lang::prelude::*;

#[error_code]
pub enum CohortError {
    #[msg("Class name is too long.")]
    ClassNameTooLong,

    #[msg("Metadata URI is too long.")]
    MetadataUriTooLong,

    #[msg("Invalid class account.")]
    InvalidClass,

    #[msg("Unauthorized admin for this class.")]
    UnauthorizedAdmin,

    #[msg("Builder is not enrolled in this class.")]
    BuilderNotInClass,

    #[msg("Invalid status transition.")]
    InvalidStatusTransition,

    #[msg("Builder is not yet completed.")]
    NotCompleted,

    #[msg("Certificate has already been minted.")]
    CertificateAlreadyMinted,

    #[msg("Unauthorized builder for this account.")]
    UnauthorizedBuilder,
}
