import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Kayıt ol",
  description: "SkillSwap'te ücretsiz hesap oluşturun.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
