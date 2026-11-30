const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return "Nama wajib diisi.";
  if (name.length < 3) return "Nama minimal 3 karakter.";
  if (name.length > 50) return "Nama maksimal 50 karakter.";
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Email wajib diisi.";
  if (!EMAIL_REGEX.test(email)) return "Format email tidak valid.";
  return undefined;
}

export function validatePassword(value: string): string | undefined {
  if (!value) return "Password wajib diisi.";
  if (value.length < 8) return "Password minimal 8 karakter.";
  if (value.length > 128) return "Password maksimal 128 karakter.";
  return undefined;
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
): string | undefined {
  if (!confirm) return "Konfirmasi password wajib diisi.";
  if (password !== confirm) return "Konfirmasi password tidak cocok.";
  return undefined;
}
