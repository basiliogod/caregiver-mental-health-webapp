import type { Metadata } from "next";
import { AdminLogin } from "@/features/admin/components/login-form";

export const metadata: Metadata = { title: "Área do Administrador" };

export default function Page() {
  return <AdminLogin />;
}
