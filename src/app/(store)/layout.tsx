import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { getCurrentUser } from "@/lib/auth/session";
import { cartCount } from "@/lib/commerce/cart";
import { getCategories } from "@/lib/catalog";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [user, count, categories] = await Promise.all([
    getCurrentUser(),
    cartCount(),
    getCategories(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        user={user}
        cartCount={count}
        categories={categories.map((category) => ({
          slug: category.slug,
          name: category.name,
          icon: category.icon,
        }))}
      />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
