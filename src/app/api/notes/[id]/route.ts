import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZodError, noteUpdateSchema, parseTagsJson } from "@/lib/validators";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.note.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Catatan tidak ditemukan" }, { status: 404 });

  try {
    const body = await req.json().catch(() => null);
    const parsed = noteUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const updated = await prisma.note.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
        ...(parsed.data.tags !== undefined
          ? { tags: JSON.stringify(Array.from(new Set(parsed.data.tags))) }
          : {}),
        ...(parsed.data.pinned !== undefined ? { pinned: parsed.data.pinned } : {}),
      },
    });

    return NextResponse.json({
      note: {
        id: updated.id,
        clientId: updated.clientId ?? undefined,
        title: updated.title,
        content: updated.content,
        tags: parseTagsJson(updated.tags),
        pinned: updated.pinned,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Update note error:", err);
    return NextResponse.json({ error: "Gagal memperbarui catatan" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.note.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Catatan tidak ditemukan" }, { status: 404 });

  await prisma.note.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
