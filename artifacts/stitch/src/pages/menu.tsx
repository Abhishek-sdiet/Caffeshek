import { useGetMenuCategories, useGetMenuItems } from "@workspace/api-client-react";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Search, Plus, Star, Minus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function Menu() {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  
  const { data: categories, isLoading: isLoadingCategories } = useGetMenuCategories();
  const { data: items, isLoading: isLoadingItems } = useGetMenuItems({ 
    search: search || undefined,
    category: activeCategory !== "All" ? activeCategory : undefined
  });
  const menuCategories = Array.isArray(categories) ? categories : [];
  const menuItems = Array.isArray(items) ? items : [];
  
  const { addItem, items: cartItems, updateQuantity } = useCart();

  const handleAddToCart = (item: any) => {
    addItem({
      menuItemId: item.id,
      menuItemName: item.name,
      price: item.price,
      qty: 1,
      image: item.image
    });
    toast.success(`Added ${item.name} to cart`);
  };

  const getFallbackImage = (category: string) => {
    const c = category.toLowerCase();
    if (c.includes('dessert')) return '/images/menu-dessert.png';
    if (c.includes('pasta')) return '/images/menu-pasta.png';
    if (c.includes('burger')) return '/images/menu-burger.png';
    return '/images/menu-pasta.png'; // default
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-serif font-bold mb-3">Our Menu</h1>
          <p className="text-muted-foreground text-lg">Fresh, seasonal ingredients crafted to perfection.</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Search dishes..." 
            className="pl-10 h-12 rounded-xl bg-card border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <ScrollArea className="w-full whitespace-nowrap mb-10 pb-4">
        <div className="flex w-max space-x-3">
          <Button
            variant={activeCategory === "All" ? "default" : "outline"}
            className={cn(
              "rounded-full px-6", 
              activeCategory === "All" && "shadow-md"
            )}
            onClick={() => setActiveCategory("All")}
          >
            All
          </Button>
          {menuCategories.map((category) => (
            <Button
              key={category}
              variant={activeCategory === category ? "default" : "outline"}
              className={cn(
                "rounded-full px-6", 
                activeCategory === category && "shadow-md"
              )}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </Button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" className="invisible" />
      </ScrollArea>

      {isLoadingItems ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl bg-muted h-96" />
          ))}
        </div>
      ) : menuItems.length === 0 ? (
        <div className="text-center py-20 bg-muted/30 rounded-3xl border border-dashed">
          <UtensilsCrossed className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-bold mb-2">No dishes found</h3>
          <p className="text-muted-foreground">Try adjusting your search or category filter.</p>
          <Button variant="outline" className="mt-6" onClick={() => { setSearch(""); setActiveCategory("All"); }}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {menuItems.map((item) => {
            const inCart = cartItems.find(i => i.menuItemId === item.id);
            return (
              <Card key={item.id} className="overflow-hidden flex flex-col group border-card-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
                <div className="aspect-[4/3] w-full overflow-hidden relative bg-muted">
                  <img 
                    src={item.image || getFallbackImage(item.category)} 
                    alt={item.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => { (e.target as HTMLImageElement).src = getFallbackImage(item.category); }}
                  />
                  <Badge className={`absolute top-3 left-3 border-none ${item.vegType === "veg" || item.isVeg ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
                    {item.vegType === "veg" || item.isVeg ? "Veg" : "Non-Veg"}
                  </Badge>
                  {item.isFeatured && (
                    <Badge className="absolute top-3 right-3 bg-primary text-white shadow-md border-none">
                      Chef's Pick
                    </Badge>
                  )}
                </div>
                <CardContent className="p-5 flex flex-col flex-1">
                  <div className="flex justify-between items-start mb-2 gap-4">
                    <h3 className="font-bold text-lg leading-tight line-clamp-2">{item.name}</h3>
                    <span className="font-bold text-lg text-primary whitespace-nowrap">${item.price.toFixed(2)}</span>
                  </div>
                  
                  {item.description && (
                    <p className="text-muted-foreground text-sm line-clamp-2 mb-4 flex-1">
                      {item.description}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between mt-auto pt-4">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="text-sm font-medium">{item.rating || '4.8'}</span>
                    </div>
                    
                    {inCart ? (
                      <div className="flex items-center gap-2 rounded-full bg-muted p-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" onClick={() => updateQuantity(item.id, inCart.qty - 1)}>
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-5 text-center text-sm font-semibold">{inCart.qty}</span>
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" onClick={() => updateQuantity(item.id, inCart.qty + 1)}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button size="sm" onClick={() => handleAddToCart(item)} className="rounded-full px-4 font-medium transition-all">
                        <span className="flex items-center gap-1"><Plus className="h-4 w-4" /> Add</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Needed UtensilsCrossed
import { UtensilsCrossed } from "lucide-react";
