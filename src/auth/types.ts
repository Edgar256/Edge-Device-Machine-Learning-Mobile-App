export type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  job_title: string;
  health_facility_name: string | null;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  remember_me: boolean;
  user: User;
};

export type LoginPayload = {
  email: string;
  password: string;
  remember_me: boolean;
};

export type SignupPayload = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  job_title: string;
  health_facility_name?: string | null;
  password: string;
};

export type AuthSession = {
  accessToken: string;
  expiresAt: number;
  rememberMe: boolean;
  user: User;
};
