import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZodError, presetCreateSchema } from "@/lib/validators";

function serializePreset(p: {
  id: string;
  clientId: string | null;
  kind: string;
  label: string;
  payload: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(p.payload);
  } catch {
    payload = {};
  }
  return {
    id: p.id,
    clientId: p.clientId ?? undefined,
    kind: p.kind,
    label: p.label,
    payload,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const kind = new URL(req.url).searchParams.get("kind");
  const rows = await prisma.savedPreset.findMany({
    where: {
      userId: user.id,
      ...(kind && ["converter", "qr", "pdf"].includes(kind) ? { kind } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 60,
  });

  return NextResponse.json({ presets: rows.map(serializePreset) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    const parsed = presetCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { clientId, kind, label, payload } = parsed.data;
    const preset = clientId
      ? await prisma.savedPreset.upsert({
          where: { userId_clientId: { userId: user.id, clientId } },
          create: {
            userId: user.id,
            clientId,
            kind,
            label,
            payload: JSON.stringify(payload),
          },
          update: {
            kind,
            label,
            payload: JSON.stringify(payload),
          },
        })
      : await prisma.savedPreset.create({
          data: {
            userId: user.id,
            kind,
            label,
            payload: JSON.stringify(payload),
          },
        });

    return NextResponse.json({ preset: serializePreset(preset) }, { status: 201 });
  } catch (err) {
    console.error("Create preset error:", err);
    return NextResponse.json({ error: "Gagal menyimpan preset" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID preset wajib disertakan" }, { status: 400 });

  await prisma.savedPreset.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
