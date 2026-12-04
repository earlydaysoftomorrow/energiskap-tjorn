import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getUserWithRole } from "@/lib/auth/getUserWithRole";
import { LogoMark } from "@/components/site/LogoMark";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getUserWithRole();
  if (user) redirect("/");

  return (
    <main className="min-h-screen bg-skin-bg flex flex-col items-center justify-center p-6">
      <Link href="/" className="flex items-center gap-2.5 mb-8 text-skin-ink no-underline">
        <LogoMark size={44} />
        <span className="font-serif font-semibold text-xl">Energiskap Tjörn</span>
      </Link>
      <div className="w-full max-w-sm bg-skin-surface border border-skin-border rounded-[22px] p-7 shadow-sm">
        <h1 className="font-serif text-2xl font-semibold text-skin-ink">Logga in</h1>
        <p className="mt-1 text-sm text-skin-muted">
          För medlemmar och administratörer.
        </p>
        <LoginForm />
      </div>
      <p className="mt-6 text-sm text-skin-muted">
        Inte medlem än?{" "}
        <Link href="/bli-medlem" className="text-skin-primary font-medium">
          Bli medlem
        </Link>
      </p>
    </main>
  );
}
