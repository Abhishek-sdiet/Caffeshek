import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetSeats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCircle2, ConciergeBell, TableProperties } from "lucide-react";
import { toast } from "sonner";

type WaiterOrder = {
  id: string;
  customerName?: string;
  tableNumber?: string;
  items: Array<{ menuItemName: string; qty: number }>;
  specialInstructions?: string;
  status: string;
  createdAt: string;
};

async function fetchWithAuth<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("stitch_token") ?? ""}`,
      ...init?.headers,
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

export default function WaiterDashboard() {
  const queryClient = useQueryClient();
  const previousPendingCount = useRef(0);
  const { data: seats = [] } = useGetSeats({
    query: {
      refetchInterval: 5000,
    },
  });
  const { data: pendingOrders = [] } = useQuery<WaiterOrder[]>({
    queryKey: ["waiter-pending-orders"],
    queryFn: () => fetchWithAuth("/api/waiter/orders/pending"),
    refetchInterval: 5000,
  });
  const { data: servedOrders = [] } = useQuery<WaiterOrder[]>({
    queryKey: ["waiter-served-orders"],
    queryFn: () => fetchWithAuth("/api/orders?status=picked_up,served"),
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (pendingOrders.length > previousPendingCount.current) {
      toast.success("New order ready to serve");
    }
    previousPendingCount.current = pendingOrders.length;
  }, [pendingOrders.length]);

  const refreshOrders = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["waiter-pending-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["waiter-served-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["/api/seats"] }),
    ]);
  };

  const receivedMutation = useMutation({
    mutationFn: (id: string) => fetchWithAuth(`/api/waiter/orders/${id}/received`, { method: "PATCH" }),
    onSuccess: async () => {
      toast.success("Order received from kitchen");
      await refreshOrders();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update order"),
  });

  const servedMutation = useMutation({
    mutationFn: (id: string) => fetchWithAuth(`/api/waiter/orders/${id}/served`, { method: "PATCH" }),
    onSuccess: async () => {
      toast.success("Order served");
      await refreshOrders();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update order"),
  });

  const tableMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "available" | "occupied" | "reserved" }) =>
      fetchWithAuth(`/api/tables/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: async () => {
      toast.success("Table status updated");
      await queryClient.invalidateQueries({ queryKey: ["/api/seats"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Failed to update table"),
  });

  const pickedUpOrders = servedOrders.filter((order) => order.status === "picked_up");
  const completedOrders = servedOrders.filter((order) => order.status === "served");

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8 animate-in fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">Waiter Dashboard</h1>
          <p className="text-muted-foreground">Track ready orders and update table status in real time.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-primary">
          <Bell className="h-4 w-4" />
          <span className="text-sm font-medium">{pendingOrders.length} pending serving</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ConciergeBell className="h-5 w-5" /> Pending Serving
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                No ready orders at the moment.
              </div>
            ) : (
              pendingOrders.map((order) => (
                <div key={order.id} className="rounded-xl border p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Order #{order.id.slice(0, 8)}</span>
                        <Badge variant="secondary">Table {order.tableNumber || "-"}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{order.customerName || "Guest"}</p>
                    </div>
                    <Badge className="bg-green-600 text-white">Ready</Badge>
                  </div>
                  <div className="space-y-1 text-sm">
                    {order.items.map((item, index) => (
                      <div key={`${order.id}-${index}`} className="text-muted-foreground">
                        {item.qty}x {item.menuItemName}
                      </div>
                    ))}
                  </div>
                  {order.specialInstructions ? (
                    <div className="rounded-md bg-muted px-3 py-2 text-sm">
                      Special instructions: {order.specialInstructions}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => receivedMutation.mutate(order.id)} disabled={receivedMutation.isPending}>
                      Received from Kitchen
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TableProperties className="h-5 w-5" /> Table Status Editor
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {seats.map((seat) => (
              <div key={seat.id} className="rounded-lg border p-3">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">Table {seat.seatNumber}</div>
                    <div className="text-xs text-muted-foreground">{seat.zone || "Main floor"}</div>
                  </div>
                  <Badge variant="outline" className="capitalize">{seat.status}</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["available", "occupied", "reserved"] as const).map((status) => (
                    <Button
                      key={status}
                      size="sm"
                      variant={seat.status === status ? "default" : "outline"}
                      onClick={() => tableMutation.mutate({ id: seat.id, status })}
                      disabled={tableMutation.isPending}
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Picked Up</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pickedUpOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
                No orders currently in delivery.
              </div>
            ) : (
              pickedUpOrders.map((order) => (
                <div key={order.id} className="rounded-lg border p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium">Order #{order.id.slice(0, 8)}</div>
                    <div className="text-sm text-muted-foreground">Table {order.tableNumber || "-"}</div>
                  </div>
                  <Button onClick={() => servedMutation.mutate(order.id)} disabled={servedMutation.isPending}>
                    <CheckCircle2 className="h-4 w-4 mr-2" /> Served
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Served Orders History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {completedOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
                No served orders yet.
              </div>
            ) : (
              completedOrders.slice(0, 10).map((order) => (
                <div key={order.id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Order #{order.id.slice(0, 8)}</div>
                      <div className="text-sm text-muted-foreground">
                        Table {order.tableNumber || "-"} • {order.customerName || "Guest"}
                      </div>
                    </div>
                    <Badge className="bg-emerald-600 text-white">Served</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
