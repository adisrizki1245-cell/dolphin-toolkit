import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid").max(200),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(128, "Password maksimal 128 karakter"),
  name: z.string().trim().min(1, "Nama tidak boleh kosong").max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid").max(200),
  password: z.string().min(1, "Password wajib diisi").max(128),
});

export const noteCreateSchema = z.object({
  clientId: z.string().trim().max(100).optional(),
  title: z.string().max(200).default(""),
  content: z.string().max(100_000).default(""),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
  pinned: z.boolean().default(false),
});

export const noteUpdateSchema = z.object({
  title: z.string().max(200).optional(),
  content: z.string().max(100_000).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).optional(),
  pinned: z.boolean().optional(),
});

export const calcHistoryCreateSchema = z.object({
  clientId: z.string().trim().max(100).optional(),
  mode: z.enum(["standard", "scientific", "percent"]),
  expression: z.string().min(1).max(300),
  result: z.string().min(1).max(120),
});

export const presetCreateSchema = z.object({
  clientId: z.string().trim().max(100).optional(),
  kind: z.enum(["converter", "qr", "pdf"]),
  label: z.string().trim().min(1, "Nama preset wajib diisi").max(80),
  payload: z.record(z.string(), z.unknown()),
});

export const syncPayloadSchema = z.object({
  notes: z
    .array(
      z.object({
        clientId: z.string().trim().min(1).max(100),
        title: z.string().max(200),
        content: z.string().max(100_000),
        tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
        pinned: z.boolean().default(false),
        updatedAt: z.string().optional(),
      })
    )
    .max(200)
    .default([]),
  calcHistory: z
    .array(
      z.object({
        clientId: z.string().trim().min(1).max(100),
        mode: z.enum(["standard", "scientific", "percent"]),
        expression: z.string().min(1).max(300),
        result: z.string().min(1).max(120),
        createdAt: z.string().optional(),
      })
    )
    .max(100)
    .default([]),
  presets: z
    .array(
      z.object({
        clientId: z.string().trim().min(1).max(100),
        kind: z.enum(["converter", "qr", "pdf"]),
        label: z.string().trim().min(1).max(80),
        payload: z.record(z.string(), z.unknown()),
      })
    )
    .max(100)
    .default([]),
});

export function parseTagsJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

export function formatZodError(err: z.ZodError): string {
  const first = err.issues[0];
  return first?.message ?? "Data yang dikirim tidak valid";
}
