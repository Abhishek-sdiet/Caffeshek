import { useGetOrders, useUpdateOrderStatus, getGetOrdersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, ChefHat, CheckCircle2, Package, Search } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";

export default function StaffOrders() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data: orders = [], isLoading } = useGetOrders(
    { status: filter === "all" ? "placed,preparing" : filter },
    { query: { refetchInterval: 5000 } }
  );

  const updateStatusMut = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        toast.success("Order status updated");
        queryClient.invalidateQueries({ queryKey: getGetOrdersQueryKey() });
      },
      onError: (err) => toast.error(err.message)
    }
  });

  const handleUpdateStatus = (id: string, status: "placed" | "preparing" | "ready" | "picked_up" | "served" | "cancelled") => {
    updateStatusMut.mutate({ id, data: { status } });
  };

  const filteredOrders = orders.filter(o => 
    o.id.includes(search) || 
    (o.customerName && o.customerName.toLowerCase().includes(search.toLowerCase())) ||
    (o.tableNumber && o.tableNumber.includes(search))
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl animate-in fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-serif">Kitchen Queue</h1>
          <p className="text-muted-foreground">Manage the kitchen queue</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search orders..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-full sm:w-64"
            />
          </div>
          <div className="flex rounded-md shadow-sm">
            <Button 
              variant={filter === "all" ? "default" : "outline"} 
              className="rounded-r-none"
              onClick={() => setFilter("all")}
            >
              All Active
            </Button>
            <Button 
              variant={filter === "placed" ? "default" : "outline"} 
              className="rounded-none border-l-0"
              onClick={() => setFilter("placed")}
            >
              New
            </Button>
            <Button 
              variant={filter === "preparing" ? "default" : "outline"} 
              className="rounded-l-none border-l-0"
              onClick={() => setFilter("preparing")}
            >
              Preparing
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-64 bg-muted animate-pulse rounded-xl" />)}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-20 bg-muted/20 rounded-xl border border-dashed">
          <ChefHat className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-bold mb-2">No active orders</h3>
          <p className="text-muted-foreground">The kitchen is clear. Take a breather!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrders.map(order => (
            <Card key={order.id} className={`border-2 overflow-hidden ${
              order.status === 'placed' ? 'border-primary/50 bg-primary/5' : 
              order.status === 'preparing' ? 'border-amber-500/50 bg-amber-500/5' : 
              'border-green-500/50 bg-green-500/5'
            }`}>
              <CardHeader className="pb-3 border-b bg-background/50">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      #{order.id.substring(0, 6)}
                      {order.tableNumber && (
                        <Badge variant="outline" className="bg-background">Table {order.tableNumber}</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {format(new Date(order.createdAt), "h:mm a")}
                    </p>
                  </div>
                  <Badge className={`
                    ${order.status === 'placed' ? 'bg-primary hover:bg-primary text-white' : ''}
                    ${order.status === 'preparing' ? 'bg-amber-500 hover:bg-amber-500 text-white' : ''}
                    ${order.status === 'ready' ? 'bg-green-500 hover:bg-green-500 text-white' : ''}
                  `}>
                    {order.status.toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="p-0">
                <div className="p-4 space-y-3 min-h-[120px]">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex gap-3 text-sm">
                      <span className="font-bold w-6 text-right">{item.qty}x</span>
                      <div>
                        <p className="font-medium">{item.menuItemName}</p>
                        {item.notes && <p className="text-xs text-destructive font-medium mt-0.5">Note: {item.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="p-4 bg-background/50 border-t flex gap-2">
                  {order.status === 'placed' && (
                    <Button 
                      className="w-full bg-amber-500 hover:bg-amber-600 text-white" 
                      onClick={() => handleUpdateStatus(order.id, 'preparing')}
                      disabled={updateStatusMut.isPending}
                    >
                      <ChefHat className="h-4 w-4 mr-2" /> Start Cooking
                    </Button>
                  )}
                  {order.status === 'preparing' && (
                    <Button 
                      className="w-full bg-green-500 hover:bg-green-600 text-white" 
                      onClick={() => handleUpdateStatus(order.id, 'ready')}
                      disabled={updateStatusMut.isPending}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" /> Mark Ready
                    </Button>
                  )}
                  {order.status === 'ready' && (
                    <div className="w-full rounded-md border border-green-500/30 bg-green-500/10 px-3 py-2 text-center text-sm font-medium text-green-700">
                      Waiting for waiter pickup
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
