import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import { Minus, Plus, Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

async function getLastOrder() {
  const token = localStorage.getItem("stitch_token");
  if (!token) return null;

  const response = await fetch("/api/orders/last", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, tax, serviceFee, total, addItem } = useCart();
  const [, setLocation] = useLocation();
  const { data: lastOrder } = useQuery({
    queryKey: ["last-order"],
    queryFn: getLastOrder,
    enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token"),
  });

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-4xl flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in">
        <div className="h-24 w-24 rounded-full bg-muted flex items-center justify-center mb-6">
          <ShoppingBag className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="text-3xl font-serif font-bold mb-3">Your cart is empty</h2>
        <p className="text-muted-foreground mb-8 text-center max-w-md">
          Looks like you haven't added any delicious items to your cart yet. Explore our menu to discover your next favorite meal.
        </p>
        <Button size="lg" onClick={() => setLocation("/menu")} className="rounded-full px-8 h-12">
          Explore Menu
        </Button>
        {lastOrder?.items?.length ? (
          <Card className="mt-8 w-full max-w-2xl text-left">
            <CardContent className="p-6 space-y-4">
              <div>
                <h3 className="text-lg font-bold">Add Again</h3>
                <p className="text-sm text-muted-foreground">Re-add your last completed order in one tap.</p>
              </div>
              <div className="space-y-2">
                {lastOrder.items.map((item: any, index: number) => (
                  <div key={`${item.menuItemId}-${index}`} className="text-sm text-muted-foreground">
                    {item.qty}x {item.menuItemName}
                  </div>
                ))}
              </div>
              <Button onClick={() => {
                lastOrder.items.forEach((item: any) => addItem({
                  menuItemId: item.menuItemId,
                  menuItemName: item.menuItemName,
                  qty: item.qty,
                  price: item.price,
                  notes: item.notes,
                }));
                setLocation("/checkout");
              }}>
                Add Again
              </Button>
            </CardContent>
          </Card>
        ) : null}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl animate-in fade-in">
      <h1 className="text-3xl md:text-4xl font-serif font-bold mb-8">Your Cart</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          {items.map((item) => (
            <Card key={item.menuItemId} className="border-card-border overflow-hidden">
              <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                <div className="h-24 w-24 sm:h-32 sm:w-32 shrink-0 rounded-xl overflow-hidden bg-muted">
                  <img 
                    src={item.image || "/images/menu-pasta.png"} 
                    alt={item.menuItemName} 
                    className="h-full w-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/images/menu-pasta.png'; }}
                  />
                </div>
                
                <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-4 w-full">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-1">{item.menuItemName}</h3>
                    <p className="text-primary font-bold mb-3">${item.price.toFixed(2)}</p>
                    {item.notes && (
                      <p className="text-sm text-muted-foreground italic">Note: {item.notes}</p>
                    )}
                  </div>
                  
                  <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-4">
                    <div className="flex items-center gap-3 bg-muted rounded-full p-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-full hover:bg-background"
                        onClick={() => updateQuantity(item.menuItemId, item.qty - 1)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-4 text-center font-medium">{item.qty}</span>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-full hover:bg-background"
                        onClick={() => updateQuantity(item.menuItemId, item.qty + 1)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 -ml-2 sm:ml-0"
                      onClick={() => removeItem(item.menuItemId)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" /> Remove
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-1">
          <Card className="border-card-border sticky top-24">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold font-serif mb-6">Order Summary</h3>
              
              <div className="space-y-4 mb-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax (8%)</span>
                  <span className="font-medium">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service Fee (5%)</span>
                  <span className="font-medium">${serviceFee.toFixed(2)}</span>
                </div>
                
                <div className="pt-4 border-t flex justify-between items-center">
                  <span className="text-base font-bold">Total</span>
                  <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-2 mb-6">
                <Input placeholder="Promo code" className="h-10" />
                <Button variant="outline" className="h-10 px-4">Apply</Button>
              </div>

              <Button 
                size="lg" 
                className="w-full h-12 rounded-xl text-base group"
                onClick={() => setLocation("/checkout")}
              >
                Proceed to Checkout
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              
              <Button 
                variant="ghost" 
                className="w-full mt-2 text-muted-foreground"
                onClick={() => setLocation("/menu")}
              >
                Continue Shopping
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
