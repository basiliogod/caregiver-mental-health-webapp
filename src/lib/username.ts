/**
 * O registo (M0_Criar conta) só pede email e palavra-passe. O nome de
 * utilizador, único e usado nas saudações, é derivado da parte local do
 * email: "Maria.Silva@x.pt" → "maria.silva".
 */
const MIN = 3;
const MAX = 30;

export function usernameDeEmail(email: string): string {
  const local = email.trim().split("@")[0] ?? "";
  const limpo = local
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, MAX)
    .replace(/[._-]+$/g, "");
  return limpo.length >= MIN ? limpo : "cuidador";
}

/** "maria", "maria2", "maria3"… até encontrar um nome livre. */
export async function usernameLivre(
  base: string,
  ocupado: (candidato: string) => Promise<boolean>,
  tentativas = 50,
): Promise<string> {
  for (let n = 1; n <= tentativas; n++) {
    const sufixo = n === 1 ? "" : String(n);
    const candidato = `${base.slice(0, MAX - sufixo.length)}${sufixo}`;
    if (!(await ocupado(candidato))) return candidato;
  }
  // Muito improvável: um sufixo aleatório resolve a colisão.
  return `${base.slice(0, MAX - 7)}-${Math.random().toString(36).slice(2, 8)}`;
}
