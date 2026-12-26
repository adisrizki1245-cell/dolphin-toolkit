import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZodError, noteCreateSchema, parseTagsJson } from "@/lib/validators";

function serializeNote(note: {
  id: string;
  clientId: string | null;
  title: string;
  content: string;
  tags: string;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: note.id,
    clientId: note.clientId ?? undefined,
    title: note.title,
    content: note.content,
    tags: parseTagsJson(note.tags),
    pinned: note.pinned,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const tag = url.searchParams.get("tag")?.trim().toLowerCase() ?? "";
  const pinnedOnly = url.searchParams.get("pinned") === "true";

  const rows = await prisma.note.findMany({
    where: {
      userId: user.id,
      ...(pinnedOnly ? { pinned: true } : {}),
    },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });

  const notes = rows
    .map(serializeNote)
    .filter((n) => {
      if (tag && !n.tags.some((t) => t.toLowerCase() === tag)) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

  return NextResponse.json({ notes });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    const parsed = noteCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { clientId, title, content, tags, pinned } = parsed.data;
    const uniqueTags = Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean)));

    const note = clientId
      ? await prisma.note.upsert({
          where: { userId_clientId: { userId: user.id, clientId } },
          create: {
            userId: user.id,
            clientId,
            title,
            content,
            tags: JSON.stringify(uniqueTags),
            pinned,
          },
          update: {
            title,
            content,
            tags: JSON.stringify(uniqueTags),
            pinned,
          },
        })
      : await prisma.note.create({
          data: {
            userId: user.id,
            title,
            content,
            tags: JSON.stringify(uniqueTags),
            pinned,
          },
        });

    return NextResponse.json({ note: serializeNote(note) }, { status: 201 });
  } catch (err) {
    console.error("Create note error:", err);
    return NextResponse.json({ error: "Gagal menyimpan catatan" }, { status: 500 });
  }
}
