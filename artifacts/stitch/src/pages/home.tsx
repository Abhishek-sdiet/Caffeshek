import { useGetFeaturedItems, useGetMenuCategories, useGetMenuItems } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { ArrowRight, Star, Clock, Utensils, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  const [, setLocation] = useLocation();
  const { data: featuredItems, isLoading } = useGetFeaturedItems();
  const featuredMenuItems = Array.isArray(featuredItems) ? featuredItems : [];
  const lastOrderId = typeof window !== "undefined" ? localStorage.getItem("stitch_last_order_id") : null;

  const goToOrderStatus = () => {
    if (lastOrderId) {
      setLocation(`/orders/${lastOrderId}`);
      return;
    }
    setLocation("/menu");
  };

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative h-[80vh] md:h-[600px] w-full overflow-hidden bg-zinc-900">
        <div className="absolute inset-0">
          <img 
            src="/images/hero-restaurant.png" 
            alt="Stitch Restaurant Interior" 
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/90 via-zinc-900/40 to-transparent" />
        </div>
        <div className="relative h-full flex items-center">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="max-w-2xl animate-in slide-in-from-bottom-8 duration-700 fade-in zoom-in-95">
              <Badge className="bg-primary/20 text-primary border-primary/30 mb-6 font-medium px-3 py-1">
                Michelin Starred Experience
              </Badge>
              <h1 className="text-5xl md:text-7xl font-serif font-bold text-white mb-6 leading-tight">
                Warmth, elegance, <br/>and exceptional flavor.
              </h1>
              <p className="text-lg md:text-xl text-zinc-300 mb-8 leading-relaxed max-w-xl">
                Experience dining reimagined. Order to your table or for pickup, track your order live, and earn rewards with every bite.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg" className="text-lg h-14 px-8 rounded-xl bg-primary hover:bg-primary/90 text-white border-0 shadow-[0_0_40px_-10px_rgba(234,88,12,0.5)]" onClick={() => setLocation("/menu")}>
                  Explore Menu
                </Button>
                <Button size="lg" variant="outline" className="text-lg h-14 px-8 rounded-xl bg-white/10 text-white border-white/20 hover:bg-white/20 backdrop-blur-sm" onClick={() => setLocation("/seats")}>
                  Check Table Availability
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="bg-card border-card-border overflow-hidden group hover:border-primary/50 transition-colors">
              <CardContent className="p-8">
                <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Utensils className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold font-serif mb-3">Artisanal Menu</h3>
                <p className="text-muted-foreground mb-6">Browse our carefully curated selection of seasonal dishes prepared by master chefs.</p>
                <Link href="/menu" className="text-primary font-medium flex items-center gap-2 hover:gap-3 transition-all">
                  View full menu <ArrowRight className="h-4 w-4" />
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-card border-card-border overflow-hidden group hover:border-primary/50 transition-colors">
              <CardContent className="p-8">
                <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Clock className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold font-serif mb-3">Live Tracking</h3>
                <p className="text-muted-foreground mb-6">Know exactly when your food will be ready with our real-time order tracking system.</p>
                <button type="button" className="text-primary font-medium flex items-center gap-2 hover:gap-3 transition-all" onClick={goToOrderStatus}>
                  Order status <ArrowRight className="h-4 w-4" />
                </button>
              </CardContent>
            </Card>

            <Card className="bg-card border-card-border overflow-hidden group hover:border-primary/50 transition-colors">
              <CardContent className="p-8">
                <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Award className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold font-serif mb-3">Stitch Rewards</h3>
                <p className="text-muted-foreground mb-6">Earn points on every order and redeem them for exclusive dishes, drinks, and discounts.</p>
                <Link href="/rewards" className="text-primary font-medium flex items-center gap-2 hover:gap-3 transition-all">
                  Join program <ArrowRight className="h-4 w-4" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Featured Items */}
      <section className="py-24 bg-zinc-50 dark:bg-zinc-900/50">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold font-serif mb-4">Chef's Signatures</h2>
              <p className="text-muted-foreground text-lg max-w-2xl">Our most beloved dishes, crafted with passion and the finest seasonal ingredients.</p>
            </div>
            <Button variant="ghost" className="hidden md:flex items-center gap-2 text-primary hover:text-primary/80 hover:bg-primary/10" onClick={() => setLocation("/menu")}>
              See all dishes <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800 h-80" />
              ))}
            </div>
          ) : featuredMenuItems.length === 0 ? (
            <Card className="border-dashed bg-white/70 dark:bg-zinc-900/70">
              <CardContent className="py-12 text-center">
                <h3 className="text-xl font-bold font-serif mb-2">Chef&apos;s signatures are coming soon</h3>
                <p className="text-muted-foreground mb-6">
                  We could not load featured dishes right now, but the full menu is still available.
                </p>
                <Button onClick={() => setLocation("/menu")}>Browse full menu</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredMenuItems.slice(0, 4).map((item) => (
                <Link key={item.id} href={`/menu`}>
                  <Card className="h-full border-none shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group cursor-pointer bg-white dark:bg-zinc-900">
                    <div className="aspect-[4/3] w-full overflow-hidden relative">
                      <img 
                        src={item.image || `/images/menu-${item.category.toLowerCase().includes('dessert') ? 'dessert' : item.category.toLowerCase().includes('pasta') ? 'pasta' : 'burger'}.png`} 
                        alt={item.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/images/menu-pasta.png'; }}
                      />
                      {item.isVeg && (
                        <div className="absolute top-3 right-3 h-6 w-6 bg-white rounded-md shadow flex items-center justify-center border border-green-500">
                          <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-lg leading-tight line-clamp-2">{item.name}</h3>
                      </div>
                      <div className="flex items-center gap-1 mb-3">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        <span className="text-sm font-medium">{item.rating || '4.8'}</span>
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-2">
                        <span className="font-bold text-lg text-primary">${item.price.toFixed(2)}</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
          
          <div className="mt-8 text-center md:hidden">
            <Button variant="outline" className="w-full h-12" onClick={() => setLocation("/menu")}>
              See all dishes
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
