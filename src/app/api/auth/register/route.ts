import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { UserRepository } from "@/repositories/user.repository";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, username, consentimentoAnonimizacao } = body;

    // Validações de entrada
    if (!email || !password || !username) {
      return NextResponse.json(
        { error: "Todos os campos obrigatórios devem ser preenchidos." },
        { status: 400 }
      );
    }

    if (typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "O formato do endereço de e-mail é inválido." },
        { status: 400 }
      );
    }

    if (typeof username !== "string" || username.trim().length < 3) {
      return NextResponse.json(
        { error: "O nome de utilizador deve ter pelo menos 3 caracteres." },
        { status: 400 }
      );
    }

    // Mínimo de 8 caracteres na palavra-passe
    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "A palavra-passe deve conter pelo menos 8 caracteres." },
        { status: 400 }
      );
    }

    // Consentimento explícito obrigatório
    if (consentimentoAnonimizacao !== true) {
      return NextResponse.json(
        { error: "É necessário aceitar a política de privacidade e tratamento de dados." },
        { status: 400 }
      );
    }

    // Verificar se o e-mail já existe através do Repositório
    const existingEmail = await UserRepository.findByEmail(email);
    if (existingEmail) {
      return NextResponse.json(
        { error: "Já existe uma conta registada com este endereço de e-mail." },
        { status: 409 }
      );
    }

    // Verificar se o nome de utilizador já existe
    const existingUsername = await UserRepository.findByUsername(username);
    if (existingUsername) {
      return NextResponse.json(
        { error: "Já existe uma conta registada com este nome de utilizador." },
        { status: 409 }
      );
    }

    // Criptografar palavra-passe e criar cuidador
    const passwordHash = await hashPassword(password);
    const novoCuidador = await UserRepository.createCuidador({
      email,
      passwordHash,
      username,
      consentimentoAnonimizacao,
    });

    // Iniciar sessão automaticamente após o registo
    await setSessionCookie({
      userId: novoCuidador.id,
      email: novoCuidador.email,
      role: novoCuidador.role,
      username: novoCuidador.username,
    });

    return NextResponse.json(
      {
        message: "Conta criada com sucesso.",
        user: {
          id: novoCuidador.id,
          email: novoCuidador.email,
          username: novoCuidador.username,
          role: novoCuidador.role,
          temaEscuro: novoCuidador.temaEscuro,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro no registo:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar conta. Tente novamente." },
      { status: 500 }
    );
  }
}