import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { UserRepository } from "@/repositories/user.repository";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { usernameDeEmail, usernameLivre } from "@/lib/username";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, username, consentimentoAnonimizacao } = body;

    // Validações de entrada (o nome de utilizador é opcional: o ecrã de
    // registo só pede email e palavra-passe, e o nome deriva do email).
    if (!email || !password) {
      return NextResponse.json(
        { error: "Todos os campos obrigatórios devem ser preenchidos." },
        { status: 400 },
      );
    }

    if (typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "O formato do endereço de e-mail é inválido." },
        { status: 400 },
      );
    }

    if (
      username !== undefined &&
      (typeof username !== "string" || username.trim().length < 3)
    ) {
      return NextResponse.json(
        { error: "O nome de utilizador deve ter pelo menos 3 caracteres." },
        { status: 400 },
      );
    }

    // Mínimo de 8 caracteres na palavra-passe
    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "A palavra-passe deve conter pelo menos 8 caracteres." },
        { status: 400 },
      );
    }

    // Consentimento explícito obrigatório
    if (consentimentoAnonimizacao !== true) {
      return NextResponse.json(
        {
          error:
            "É necessário aceitar a política de privacidade e tratamento de dados.",
        },
        { status: 400 },
      );
    }

    // Verificar se o e-mail já existe através do Repositório
    const existingEmail = await UserRepository.findByEmail(email);
    if (existingEmail) {
      return NextResponse.json(
        { error: "Já existe uma conta registada com este endereço de e-mail." },
        { status: 409 },
      );
    }

    // Nome de utilizador escolhido: tem de estar livre. Derivado do email:
    // procura-se uma variante livre ("maria", "maria2", …).
    let nome: string;
    if (typeof username === "string") {
      const existingUsername = await UserRepository.findByUsername(username);
      if (existingUsername) {
        return NextResponse.json(
          { error: "Já existe uma conta registada com este nome de utilizador." },
          { status: 409 },
        );
      }
      nome = username;
    } else {
      nome = await usernameLivre(
        usernameDeEmail(email),
        async (candidato) =>
          Boolean(await UserRepository.findByUsername(candidato)),
      );
    }

    // Criptografar palavra-passe e criar cuidador
    const passwordHash = await hashPassword(password);
    const novoCuidador = await UserRepository.createCuidador({
      email,
      passwordHash,
      username: nome,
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
        },
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro no registo:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar conta. Tente novamente." },
      { status: 500 },
    );
  }
}
