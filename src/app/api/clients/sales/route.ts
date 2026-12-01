import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientRecentSales } from "@/lib/services/clientService";
import { validateSession } from "@/lib/session";
import {
  CLIENT_SALES_DEFAULT_LIMIT,
  CLIENT_SALES_MAX_LIMIT,
} from "@/lib/constants/clientSales";

const querySchema = z.object({
  name: z.string().trim().min(1),
  limit: z.coerce.number().int().min(1).max(CLIENT_SALES_MAX_LIMIT).default(CLIENT_SALES_DEFAULT_LIMIT),
});

export async function GET(request: NextRequest) {
  try {
    const session = await validateSession();
    if (!session) {
      return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const parsedQuery = querySchema.safeParse({
      name: request.nextUrl.searchParams.get("name") ?? "",
      limit: request.nextUrl.searchParams.get("limit") ?? undefined,
    });
    if (!parsedQuery.success) {
      return NextResponse.json({ error: "Parámetros inválidos." }, { status: 400 });
    }

    const sales = await getClientRecentSales(parsedQuery.data.name, parsedQuery.data.limit);
    return NextResponse.json(sales);
  } catch (error) {
    console.error("[GET /api/clients/sales]", error);
    return NextResponse.json({ error: "Error al obtener ventas del cliente." }, { status: 500 });
  }
}
