export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  accessToken: string;
  expiresAtUtc: string;
  userId: number;
  email: string;
}
