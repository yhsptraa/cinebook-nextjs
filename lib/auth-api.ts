import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from "@/types/auth";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    throw new AuthError("Tidak dapat terhubung ke server. Coba lagi.");
  }

  const payload = (await response.json().catch(() => null)) as
    | {
        user?: User | null;
        error?: string;
        details?: { message: string }[];
      }
    | null;

  if (!response.ok) {
    const validationMessage = payload?.details?.[0]?.message;
    throw new AuthError(
      validationMessage || payload?.error || "Terjadi kesalahan. Coba lagi.",
    );
  }

  return payload as T;
}

export async function registerRequest(payload: RegisterPayload): Promise<User> {
  const result = await request<{ user: User }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return result.user;
}

export async function loginRequest(payload: LoginPayload): Promise<User> {
  const result = await request<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return result.user;
}

export async function getCurrentUserRequest(): Promise<User | null> {
  const result = await request<{ user: User | null }>("/api/auth/me", {
    method: "GET",
    cache: "no-store",
  });
  return result.user;
}

export async function logoutRequest(): Promise<void> {
  await request<{ ok: true }>("/api/auth/logout", { method: "POST" });
}

export async function updateProfileRequest(
  payload: UpdateProfilePayload,
): Promise<User> {
  const result = await request<{ user: User }>("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return result.user;
}
