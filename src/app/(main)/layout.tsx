import Header from "@/components/Header";
import { requireMember } from "@/lib/auth";

export default async function MainLayout({ children }: LayoutProps<"/">) {
  const { profile } = await requireMember();
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-2xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom)-18px)] pt-4 md:max-w-5xl md:px-8 lg:pb-16 md:pt-6">{children}</main>
    </>
  );
}
