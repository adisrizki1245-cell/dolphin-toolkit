import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { calcHistoryCreateSchema, formatZodError } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const rows = await prisma.calcHistory.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    items: rows.map((r) => ({
      id: r.id,
      clientId: r.clientId ?? undefined,
      mode: r.mode,
      expression: r.expression,
      result: r.result,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    const parsed = calcHistoryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { clientId, mode, expression, result } = parsed.data;
    const item = clientId
      ? await prisma.calcHistory.upsert({
          where: { userId_clientId: { userId: user.id, clientId } },
          create: { userId: user.id, clientId, mode, expression, result },
          update: { mode, expression, result },
        })
      : await prisma.calcHistory.create({
          data: { userId: user.id, mode, expression, result },
        });

    return NextResponse.json(
      {
        item: {
          id: item.id,
          clientId: item.clientId ?? undefined,
          mode: item.mode,
          expression: item.expression,
          result: item.result,
          createdAt: item.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create history error:", err);
    return NextResponse.json({ error: "Gagal menyimpan riwayat" }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  await prisma.calcHistory.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ ok: true });
}
