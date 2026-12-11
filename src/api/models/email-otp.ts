export type EmailOtpMethod = 'email_otp'

export interface EmailOtpChallenge {
  challenge_id: string
  method: EmailOtpMethod
  expires_at: string
}

export interface RegistrationChallenge extends EmailOtpChallenge {
  message: string
  email: string
}

export interface VerifyEmailOtpInput {
  challenge_id: string
  code: string
}
