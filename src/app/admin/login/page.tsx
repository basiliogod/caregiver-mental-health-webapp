import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@/lib/auth-routes";

// O login é comum a cuidadores e administradores; este endereço é mantido
// apenas para ligações antigas.
export default function Page() {
  redirect(LOGIN_PATH);
}
