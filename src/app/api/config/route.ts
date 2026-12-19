// GET/PUT /api/config → modelo de Texto de Disparo e Template de Stories.
import { NextResponse } from "next/server";
import { CONFIG_PADRAO, getConfig, salvarConfig, type Config } from "@/lib/config";
import { temRedis } from "@/lib/redis";

export async function GET() {
  return NextResponse.json({ config: await getConfig(), salvarDisponivel: temRedis() });
}

export async function PUT(req: Request) {
  if (!temRedis()) return NextResponse.json({ erro: "Configure o Upstash Redis para poder salvar." }, { status: 400 });
  const b = (await req.json().catch(() => null)) as Partial<Config> | null;
  if (!b?.texto || !b.story) return NextResponse.json({ erro: "Dados inválidos." }, { status: 400 });
  await salvarConfig({
    texto: { ...CONFIG_PADRAO.texto, ...b.texto },
    story: { ...CONFIG_PADRAO.story, ...b.story },
    porLoja: b.porLoja ?? {},
  });
  return NextResponse.json({ ok: true });
}
