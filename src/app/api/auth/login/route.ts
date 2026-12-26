import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { attachSessionCookie, createSession, toSafeUser, verifyPassword } from "@/lib/auth";
import { formatZodError, loginSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
    }

    const { token, expiresAt } = await createSession(user.id);
    const res = NextResponse.json({ user: toSafeUser(user) });
    attachSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat masuk" }, { status: 500 });
  }
}
