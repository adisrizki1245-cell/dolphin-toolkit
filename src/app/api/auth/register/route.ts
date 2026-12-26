import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { attachSessionCookie, createSession, hashPassword, toSafeUser } from "@/lib/auth";
import { formatZodError, registerSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { email, password, name } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan masuk." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        name: name || email.split("@")[0],
        passwordHash,
      },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    const { token, expiresAt } = await createSession(user.id);
    const res = NextResponse.json({ user: toSafeUser(user) }, { status: 201 });
    attachSessionCookie(res, token, expiresAt);
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat mendaftar" }, { status: 500 });
  }
}
