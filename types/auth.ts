export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string; // ISO string
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name: string;
}


export type AuthStatus = "loading" | "authenticated" | "guest";