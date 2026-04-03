import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { ShoppingBag, UtensilsCrossed, User, LogOut } from "lucide-react";
import { useCart } from "@/context/CartContext";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading } = useGetMe({
    query: {
      enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token"),
      retry: false,
    },
  });

  const { items, clearCart } = useCart();
  const cartCount = items.reduce((sum, item) => sum + item.qty, 0);
  const hideCartUi = typeof window !== "undefined" && sessionStorage.getItem("stitch_hide_cart") === "1";
  const kitchenRole = user?.role === "kitchen" || user?.role === "staff";

  const logoutMut = useLogout({
    mutation: {
      onSuccess: () => {
        clearCart();
        localStorage.removeItem("stitch_token");
        sessionStorage.setItem("stitch_hide_cart", "1");
        window.location.href = "/";
      },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto max-w-7xl flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <UtensilsCrossed className="h-6 w-6 text-primary" />
            <span className="font-serif text-xl font-bold text-foreground">Stitch</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {(!user || user.role === "customer") && (
              <>
                <Link href="/menu" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Menu</Link>
                <Link href="/seats" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Seats</Link>
                <Link href="/rewards" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Rewards</Link>
              </>
            )}
            {kitchenRole && (
              <>
                <Link href="/staff/orders" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Orders</Link>
                <Link href="/staff/shifts" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Shifts</Link>
                <Link href="/staff/history" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">History</Link>
              </>
            )}
            {user?.role === "waiter" && (
              <>
                <Link href="/waiter/dashboard" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
                <Link href="/seats" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Tables</Link>
              </>
            )}
            {user?.role === "admin" && (
              <>
                <Link href="/admin/dashboard" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
                <Link href="/admin/inventory" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Inventory</Link>
                <Link href="/admin/financial" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Financials</Link>
                <Link href="/admin/seats" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Tables</Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {(!user || user.role === "customer") && !hideCartUi && (
              <Button variant="ghost" size="icon" className="relative" onClick={() => setLocation("/cart")}>
                <ShoppingBag className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {cartCount}
                  </span>
                )}
              </Button>
            )}

            {isLoading ? (
              <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
            ) : user ? (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => setLocation("/profile")}>
                  <User className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => logoutMut.mutate()}>
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => setLocation("/login")}>Log in</Button>
                <Button onClick={() => setLocation("/signup")}>Sign up</Button>
              </div>
            )}
          </div>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col relative">
        {children}
      </main>

      <footer className="border-t py-8 bg-card text-card-foreground">
        <div className="container mx-auto max-w-7xl px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-muted-foreground" />
            <span className="font-serif font-bold text-muted-foreground">Stitch</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Stitch Restaurant Management.
          </p>
        </div>
      </footer>
    </div>
  );
}
