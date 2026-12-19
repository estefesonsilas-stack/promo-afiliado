// GET /api/fila → promoções recebidas (mais novas primeiro).
import { NextResponse } from "next/server";
import { listarItens } from "@/lib/fila";
import { temRedis } from "@/lib/redis";

export async function GET() {
  if (!temRedis()) return NextResponse.json({ erro: "Configure o Upstash Redis para usar a fila." }, { status: 400 });
  return NextResponse.json({ itens: await listarItens(50) });
}
