import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from "@/types/auth";

const USERS_KEY = "cinebook_users";
const SESSION_KEY = "cinebook_session";
const SESSION_EVENT = "cinebook:session-change";

interface StoredUser extends User {
  password: string;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

const delay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

function toPublicUser(user: StoredUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/* ------------------------------ Request API ------------------------------ */

export async function registerRequest(payload: RegisterPayload): Promise<User> {
  await delay();
  const users = readUsers();
  const email = payload.email.trim().toLowerCase();

  if (users.some((u) => u.email === email)) {
    throw new AuthError("Email sudah terdaftar. Silakan login.");
  }

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    name: payload.name.trim(),
    email,
    password: payload.password,
    createdAt: new Date().toISOString(),
  };

  writeUsers([...users, newUser]);
  return toPublicUser(newUser);
}

export async function loginRequest(payload: LoginPayload): Promise<User> {
  await delay();
  const email = payload.email.trim().toLowerCase();
  const found = readUsers().find((u) => u.email === email);

  if (!found || found.password !== payload.password) {
    throw new AuthError("Email atau password salah.");
  }

  return toPublicUser(found);
}

export async function updateProfileRequest(
  userId: string,
  payload: UpdateProfilePayload,
): Promise<User> {
  await delay(300);
  const users = readUsers();
  const index = users.findIndex((u) => u.id === userId);

  if (index === -1) {
    throw new AuthError("Akun tidak ditemukan.");
  }

  users[index] = { ...users[index], name: payload.name.trim() };
  writeUsers(users);
  return toPublicUser(users[index]);
}

/* --------------------------- Session (external store) --------------------------- */

let cachedRaw: string | null | undefined;
let cachedUser: User | null = null;

/** Snapshot untuk useSyncExternalStore. Mengembalikan referensi stabil selama data tidak berubah. */
export function getSessionSnapshot(): User | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedUser = raw ? (JSON.parse(raw) as User) : null;
    } catch {
      cachedUser = null;
    }
  }
  return cachedUser;
}

/** `undefined` = di server / saat hydration, artinya status masih "loading". */
export function getServerSessionSnapshot(): User | null | undefined {
  return undefined;
}

export function subscribeSession(callback: () => void): () => void {
  window.addEventListener("storage", callback); // sinkron antar tab
  window.addEventListener(SESSION_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SESSION_EVENT, callback);
  };
}

export function saveSession(user: User) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}
