import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(50, "Nama maksimal 50 karakter."),
  email: z
    .string()
    .trim()
    .max(255, "Email terlalu panjang.")
    .email("Format email tidak valid.")
    .transform((email) => email.toLowerCase()),
  password: z.string().min(8, "Password minimal 8 karakter.").max(128, "Password maksimal 128 karakter."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(255, "Email atau password salah.")
    .email("Email atau password salah.")
    .transform((email) => email.toLowerCase()),
  password: z.string().min(1, "Email atau password salah.").max(128, "Email atau password salah."),
});

export const updateProfileSchema = z.object({
  name: registerSchema.shape.name,
});
