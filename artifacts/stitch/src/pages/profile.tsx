import { useEffect, useState } from "react";
import { useGetMe, useGetOrders, useLogout } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogOut, Package, Save, Upload, Star } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";

export default function Profile() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { clearCart } = useCart();
  const { data: user, isLoading: isUserLoading } = useGetMe({
    query: {
      enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token"),
    },
  });
  const { data: orders, isLoading: isOrdersLoading } = useGetOrders(
    { customerId: user?.id },
    {
      query: {
        enabled: !!user?.id,
      },
    },
  );
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    profileImage: "",
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
      profileImage: user.profileImage ?? "",
    });
  }, [user]);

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

  if (isUserLoading) {
    return <div className="p-10 text-center">Loading profile...</div>;
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!/^\d{10}$/.test(formData.phone)) {
      toast.error("Phone number must be exactly 10 digits");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("stitch_token") ?? ""}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleProfileImageChange = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormData((current) => ({ ...current, profileImage: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl animate-in fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          <Card className="text-center overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-primary/20 to-primary/5" />
            <CardContent className="px-6 pb-6 pt-0 relative">
              <Avatar className="h-24 w-24 mx-auto -mt-12 mb-4 border-4 border-background bg-muted">
                <AvatarImage src={formData.profileImage} />
                <AvatarFallback className="text-2xl font-serif bg-primary/10 text-primary">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <h2 className="text-2xl font-bold font-serif mb-1">{user.name}</h2>
              <p className="text-muted-foreground text-sm mb-4">{user.email}</p>

              <div className="flex flex-wrap justify-center gap-2 mb-6">
                <Badge variant="secondary" className="capitalize">{user.role}</Badge>
                {user.rewardPoints !== undefined && (
                  <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none">
                    {user.rewardPoints} Points
                  </Badge>
                )}
              </div>

              <div className="space-y-2">
                {user.role === "customer" ? (
                  <Button variant="outline" className="w-full justify-start" onClick={() => setLocation("/rewards")}>
                    <Star className="h-4 w-4 mr-2" /> My Rewards
                  </Button>
                ) : null}
                <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => logoutMut.mutate()}>
                  <LogOut className="h-4 w-4 mr-2" /> Sign Out
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Edit Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSave}>
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={formData.name} onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(event) => setFormData((current) => ({ ...current, email: event.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={formData.phone} onChange={(event) => setFormData((current) => ({ ...current, phone: event.target.value.replace(/\D/g, "").slice(0, 10) }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profileImage">Profile Picture</Label>
                  <Input id="profileImage" type="file" accept="image/*" onChange={(event) => handleProfileImageChange(event.target.files?.[0])} />
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Upload className="h-3.5 w-3.5" />
                    Upload a new photo to replace the current one.
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={isSaving}>
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" /> Order History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {user.role !== "customer" ? (
                <div className="text-center py-16 text-muted-foreground">
                  Orders are only shown for customer accounts.
                </div>
              ) : isOrdersLoading ? (
                <div className="p-8 flex justify-center"><div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" /></div>
              ) : !orders || orders.length === 0 ? (
                <div className="text-center py-16">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium mb-2">No orders yet</h3>
                  <p className="text-muted-foreground mb-6">You haven't placed any orders with us.</p>
                  <Button onClick={() => setLocation("/menu")}>Browse Menu</Button>
                </div>
              ) : (
                <div className="divide-y">
                  {orders.map((order) => (
                    <div key={order.id} className="p-6 hover:bg-muted/30 transition-colors">
                      <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold">Order #{order.id.substring(0, 8)}</span>
                            <Badge variant={order.status === "served" ? "default" : order.status === "cancelled" ? "destructive" : "secondary"} className="capitalize text-xs py-0 h-5">
                              {order.status.replace("_", " ")}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(order.createdAt), "MMM d, yyyy • h:mm a")}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">${order.total.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">{order.items.length} items</p>
                        </div>
                      </div>

                      <div className="bg-muted/50 rounded-lg p-3 text-sm mb-4">
                        <p className="line-clamp-1 text-muted-foreground">
                          {order.items.map((item) => `${item.qty}x ${item.menuItemName}`).join(", ")}
                        </p>
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setLocation(`/orders/${order.id}`)}>
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
