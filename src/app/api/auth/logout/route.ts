import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearSessionCookie();
    return NextResponse.json(
      { message: "Sessão terminada com sucesso." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao terminar sessão:", error);
    return NextResponse.json(
      { error: "Erro interno ao terminar sessão." },
      { status: 500 }
    );
  }
}