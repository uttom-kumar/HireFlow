export interface IOtp {
  email: string;
  otp: number;
  isVerified: boolean;
  attempts: number;
  resetTokenHash?: string | null;
  expAt: Date;
}
