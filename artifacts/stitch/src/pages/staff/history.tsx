import { useGetOrders } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, History } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

export default function StaffHistory() {
  const [search, setSearch] = useState("");
  const { data: orders = [], isLoading } = useGetOrders({ status: "ready,picked_up,served,cancelled" });

  const filteredOrders = orders.filter(o => 
    o.id.includes(search) || 
    (o.customerName && o.customerName.toLowerCase().includes(search.toLowerCase())) ||
    (o.tableNumber && o.tableNumber.includes(search))
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl animate-in fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-serif">Order History</h1>
          <p className="text-muted-foreground">Past and completed orders</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search history..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Table</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">Loading history...</TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  <History className="h-8 w-8 mx-auto mb-2 opacity-20" />
                  No order history found
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium text-xs font-mono">{order.id.substring(0, 8)}</TableCell>
                  <TableCell>{format(new Date(order.createdAt), "MMM d, h:mm a")}</TableCell>
                  <TableCell>{order.customerName || "Guest"}</TableCell>
                  <TableCell>{order.tableNumber || "-"}</TableCell>
                  <TableCell className="font-bold">${order.total.toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={order.status === 'served' ? 'default' : 'destructive'} className="capitalize">
                      {order.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
