import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZodError, syncPayloadSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    const parsed = syncPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { notes, calcHistory, presets } = parsed.data;

    await prisma.$transaction(async (tx) => {
      for (const n of notes) {
        const uniqueTags = Array.from(new Set(n.tags.map((t) => t.trim()).filter(Boolean)));
        await tx.note.upsert({
          where: { userId_clientId: { userId: user.id, clientId: n.clientId } },
          create: {
            userId: user.id,
            clientId: n.clientId,
            title: n.title,
            content: n.content,
            tags: JSON.stringify(uniqueTags),
            pinned: n.pinned,
          },
          update: {
            title: n.title,
            content: n.content,
            tags: JSON.stringify(uniqueTags),
            pinned: n.pinned,
          },
        });
      }

      for (const h of calcHistory) {
        await tx.calcHistory.upsert({
          where: { userId_clientId: { userId: user.id, clientId: h.clientId } },
          create: {
            userId: user.id,
            clientId: h.clientId,
            mode: h.mode,
            expression: h.expression,
            result: h.result,
          },
          update: {
            mode: h.mode,
            expression: h.expression,
            result: h.result,
          },
        });
      }

      for (const p of presets) {
        await tx.savedPreset.upsert({
          where: { userId_clientId: { userId: user.id, clientId: p.clientId } },
          create: {
            userId: user.id,
            clientId: p.clientId,
            kind: p.kind,
            label: p.label,
            payload: JSON.stringify(p.payload),
          },
          update: {
            kind: p.kind,
            label: p.label,
            payload: JSON.stringify(p.payload),
          },
        });
      }
    });

    return NextResponse.json({
      ok: true,
      synced: {
        notes: notes.length,
        calcHistory: calcHistory.length,
        presets: presets.length,
      },
    });
  } catch (err) {
    console.error("Sync error:", err);
    return NextResponse.json({ error: "Gagal menyinkronkan data lokal" }, { status: 500 });
  }
}
