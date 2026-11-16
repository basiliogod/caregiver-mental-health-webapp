/** Credencial local partilhada pelo seed e pelos testes das contas semeadas. */
export function obterPasswordSeed(): string {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.trim().length < 16 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("SEED_PASSWORD deve ter pelo menos 16 caracteres e no máximo 72 bytes UTF-8.");
  }
  return password;
}
