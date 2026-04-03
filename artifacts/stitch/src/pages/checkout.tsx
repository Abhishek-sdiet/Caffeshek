import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { ArrowLeft, CreditCard, Banknote, ShieldCheck } from "lucide-react";
import { useCreateOrder, useGetMe, useGetSeats } from "@workspace/api-client-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function Checkout() {
  const { items, total, subtotal, tax, serviceFee, clearCart } = useCart();
  const [, setLocation] = useLocation();
  const { data: user } = useGetMe({ 
    query: { enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token") } 
  });
  const { data: seats = [] } = useGetSeats();

  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash" | "upi">("card");
  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    tableNumber: "",
    specialInstructions: ""
  });

  useEffect(() => {
    setFormData((current) => ({
      ...current,
      name: user?.name || current.name,
      phone: user?.phone || current.phone,
    }));
  }, [user?.name, user?.phone]);

  const createOrder = useCreateOrder({
    mutation: {
      onSuccess: (data) => {
        clearCart();
        localStorage.setItem("stitch_last_order_id", data.id);
        toast.success("Order placed successfully!");
        setLocation(`/orders/${data.id}`);
      },
      onError: (err) => {
        toast.error("Failed to place order: " + err.message);
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!user && (!formData.name || !formData.phone)) {
      toast.error("Please provide your name and phone number");
      return;
    }

    if (!/^\d{10}$/.test(formData.phone)) {
      toast.error("Phone number must be exactly 10 digits");
      return;
    }

    createOrder.mutate({
      data: {
        items: items.map(i => ({
          menuItemId: i.menuItemId,
          qty: i.qty,
          notes: i.notes
        })),
        paymentMethod,
        tableNumber: formData.tableNumber || undefined,
        customerName: formData.name,
        customerPhone: formData.phone,
        specialInstructions: formData.specialInstructions || undefined
      }
    });
  };

  if (items.length === 0) {
    setLocation("/cart");
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-4xl animate-in fade-in">
      <Button variant="ghost" className="mb-6 pl-0 hover:bg-transparent" onClick={() => setLocation("/cart")}>
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Cart
      </Button>
      
      <h1 className="text-3xl md:text-4xl font-serif font-bold mb-8">Checkout</h1>
      
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-10">
        <div className="lg:col-span-3 space-y-8">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-4 font-serif">Customer Details</h2>
              {!user && (
                <div className="bg-primary/10 text-primary-foreground p-4 rounded-lg mb-6 flex justify-between items-center text-sm text-primary">
                  <span>Want to earn rewards?</span>
                  <Button variant="outline" size="sm" type="button" onClick={() => setLocation("/login")}>Log in</Button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input 
                    id="name" 
                    required 
                    value={formData.name} 
                    onChange={e => setFormData({...formData, name: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input 
                    id="phone" 
                    required 
                    value={formData.phone} 
                    onChange={e => setFormData({...formData, phone: e.target.value})} 
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="tableNumber">Table Number (optional, for dine-in)</Label>
                  <select
                    id="tableNumber"
                    value={formData.tableNumber}
                    onChange={e => setFormData({...formData, tableNumber: e.target.value})}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Select an available table</option>
                    {seats.filter(seat => seat.status === "available").map((seat) => (
                      <option key={seat.id} value={seat.seatNumber}>
                        Table {seat.seatNumber} {seat.zone ? `- ${seat.zone}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-4 font-serif">Payment Method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div 
                  className={`border-2 rounded-xl p-4 flex flex-col items-center gap-3 cursor-pointer transition-all ${paymentMethod === 'card' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  onClick={() => setPaymentMethod('card')}
                >
                  <CreditCard className={`h-8 w-8 ${paymentMethod === 'card' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className="font-medium">Credit Card</span>
                </div>
                <div 
                  className={`border-2 rounded-xl p-4 flex flex-col items-center gap-3 cursor-pointer transition-all ${paymentMethod === 'cash' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  onClick={() => setPaymentMethod('cash')}
                >
                  <Banknote className={`h-8 w-8 ${paymentMethod === 'cash' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className="font-medium">Cash</span>
                </div>
                <div 
                  className={`border-2 rounded-xl p-4 flex flex-col items-center gap-3 cursor-pointer transition-all ${paymentMethod === 'upi' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                  onClick={() => setPaymentMethod('upi')}
                >
                  <ShieldCheck className={`h-8 w-8 ${paymentMethod === 'upi' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className="font-medium">UPI / Digital</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-4 font-serif">Additional Instructions</h2>
              <Textarea 
                placeholder="Any dietary preferences or special requests?"
                className="min-h-[100px]"
                value={formData.specialInstructions}
                onChange={e => setFormData({...formData, specialInstructions: e.target.value})}
              />
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="sticky top-24 border-primary/20 shadow-lg">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold font-serif mb-6">Your Order</h3>
              
              <div className="space-y-4 mb-6 max-h-[300px] overflow-y-auto pr-2">
                {items.map(item => (
                  <div key={item.menuItemId} className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-sm">
                        <span className="text-primary font-bold mr-2">{item.qty}x</span> 
                        {item.menuItemName}
                      </p>
                    </div>
                    <span className="font-medium text-sm text-muted-foreground">
                      ${(item.price * item.qty).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              
              <div className="space-y-3 pt-6 border-t mb-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="font-medium">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service Fee</span>
                  <span className="font-medium">${serviceFee.toFixed(2)}</span>
                </div>
                <div className="pt-3 border-t flex justify-between items-center mt-3">
                  <span className="text-lg font-bold">Total</span>
                  <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
                </div>
              </div>

              <Button 
                type="submit" 
                size="lg" 
                className="w-full h-14 rounded-xl text-lg font-bold"
                disabled={createOrder.isPending}
              >
                {createOrder.isPending ? "Processing..." : `Pay $${total.toFixed(2)}`}
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
