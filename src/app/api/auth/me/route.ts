import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { UserRepository } from "@/repositories/user.repository";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const utilizador = await UserRepository.findById(session.userId);
    if (!utilizador) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json(
      {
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
    return NextResponse.json({ user: null }, { status: 500 });
  }
}
