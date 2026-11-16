import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { UserRepository } from "@/repositories/user.repository";
import { verifyPassword, setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Por favor, introduza o e-mail e a palavra-passe." },
        { status: 400 },
      );
    }

    // Procurar utilizador (Cuidador ou Administrador) via Repositório
    const utilizador = await UserRepository.findByEmail(email);

    // Utilizador não existe
    if (!utilizador) {
      return NextResponse.json(
        {
          error: "Credenciais inválidas. Verifique o e-mail e a palavra-passe.",
        },
        { status: 401 },
      );
    }

    // Validar hash da palavra-passe
    const isPasswordValid = await verifyPassword(
      password,
      utilizador.passwordHash,
    );
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          error: "Credenciais inválidas. Verifique o e-mail e a palavra-passe.",
        },
        { status: 401 },
      );
    }

    // Emitir cookie HttpOnly de sessão
    await setSessionCookie({
      userId: utilizador.id,
      email: utilizador.email,
      role: utilizador.role,
      username: utilizador.username,
    });

    return NextResponse.json(
      {
        message: "Sessão iniciada com sucesso.",
        user: {
          id: utilizador.id,
          email: utilizador.email,
          username: utilizador.username,
          role: utilizador.role,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro interno ao iniciar sessão." },
      { status: 500 },
    );
  }
}
