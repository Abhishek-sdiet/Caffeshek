import { useGetInventory, useUpdateInventoryItem, getGetInventoryQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, AlertCircle, Edit2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminInventory() {
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { data: inventory = [], isLoading } = useGetInventory();

  const updateMut = useUpdateInventoryItem({
    mutation: {
      onSuccess: () => {
        toast.success("Inventory updated");
        queryClient.invalidateQueries({ queryKey: getGetInventoryQueryKey() });
      },
      onError: (err) => toast.error(err.message)
    }
  });

  const handleUpdateStock = (id: string, currentQty: number, change: number) => {
    const newQty = Math.max(0, currentQty + change);
    updateMut.mutate({ id, data: { quantity: newQty } });
  };

  const filteredInventory = inventory.filter(item => 
    item.ingredientName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl animate-in fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-serif">Inventory Management</h1>
          <p className="text-muted-foreground">Track ingredients and stock levels</p>
        </div>
        
        <div className="flex gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search items..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-full"
            />
          </div>
          <Button><Plus className="h-4 w-4 mr-2" /> Add Item</Button>
        </div>
      </div>

      <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Item Name</TableHead>
              <TableHead>In Stock</TableHead>
              <TableHead>Threshold</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">Loading inventory...</TableCell>
              </TableRow>
            ) : filteredInventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  No inventory items found
                </TableCell>
              </TableRow>
            ) : (
              filteredInventory.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.ingredientName}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-lg w-12">{item.quantity}</span>
                      <span className="text-sm text-muted-foreground">{item.unit}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.lowStockThreshold} {item.unit}
                  </TableCell>
                  <TableCell>
                    {item.isLowStock ? (
                      <Badge variant="destructive" className="flex w-fit items-center gap-1">
                        <AlertCircle className="h-3 w-3" /> Low Stock
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-green-500/10 text-green-700 hover:bg-green-500/10 border-none">
                        In Stock
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleUpdateStock(item.id, item.quantity, -10)}>-10</Button>
                      <Button variant="outline" size="sm" onClick={() => handleUpdateStock(item.id, item.quantity, 10)}>+10</Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><Edit2 className="h-4 w-4" /></Button>
                    </div>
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
