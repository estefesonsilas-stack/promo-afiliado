// GET /api/fila/proximo → próximo post aprovado para o leitor enviar (ou item: null).
import { NextResponse } from "next/server";
import { proximoParaEnviar } from "@/lib/fila";
import { temRedis } from "@/lib/redis";

export async function GET() {
  if (!temRedis()) return NextResponse.json({ erro: "Configure o Upstash Redis para usar a fila." }, { status: 400 });
  return NextResponse.json({ item: await proximoParaEnviar() });
}
