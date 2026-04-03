import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ChefHat, Package, Utensils, UtensilsCrossed, Clock, Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { format } from "date-fns";

const STATUS_STEPS = [
  { id: 'placed', label: 'Order Placed', icon: Receipt },
  { id: 'preparing', label: 'Preparing', icon: ChefHat },
  { id: 'ready', label: 'Ready', icon: Package },
  { id: 'picked_up', label: 'Picked Up', icon: Utensils },
  { id: 'served', label: 'Served', icon: UtensilsCrossed },
];

export default function OrderTracking() {
  const { id } = useParams<{ id: string }>();
  
  const { data: order, isLoading } = useGetOrder(id!, {
    query: {
      enabled: !!id,
      refetchInterval: 5000 // Poll every 5 seconds
    }
  });

  if (isLoading && !order) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-3xl animate-pulse">
        <div className="h-8 w-64 bg-muted rounded mb-8 mx-auto" />
        <div className="h-64 bg-muted rounded-2xl mb-8" />
        <div className="h-40 bg-muted rounded-2xl" />
      </div>
    );
  }

  if (!order) return <div className="text-center py-20">Order not found</div>;

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.id === order.status);
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl animate-in fade-in">
      <div className="text-center mb-10">
        <Badge className="mb-4 bg-primary/10 text-primary border-none text-sm px-3 py-1">Order #{order.id.substring(0, 8)}</Badge>
        <h1 className="text-3xl md:text-4xl font-serif font-bold mb-2">Track Your Order</h1>
        <p className="text-muted-foreground flex items-center justify-center gap-2">
          <Clock className="h-4 w-4" /> 
          Placed at {format(new Date(order.createdAt), 'h:mm a')}
        </p>
      </div>

      <Card className="mb-8 border-none shadow-lg bg-card/50 backdrop-blur">
        <CardContent className="p-8">
          {isCancelled ? (
            <div className="text-center py-8">
              <div className="h-16 w-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto mb-4">
                <Utensils className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-bold text-destructive mb-2">Order Cancelled</h2>
              <p className="text-muted-foreground">This order has been cancelled. Please contact staff for details.</p>
            </div>
          ) : (
            <div className="relative">
              {/* Progress bar background line */}
              <div className="absolute top-1/2 left-0 right-0 h-1 bg-muted -translate-y-1/2 rounded-full hidden sm:block z-0" />
              
              {/* Active progress line */}
              <div 
                className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 transition-all duration-1000 hidden sm:block z-0" 
                style={{ width: `${Math.max(0, (currentStepIndex / (STATUS_STEPS.length - 1)) * 100)}%` }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 sm:gap-0 relative z-10">
                {STATUS_STEPS.map((step, index) => {
                  const isCompleted = index <= currentStepIndex;
                  const isActive = index === currentStepIndex;
                  const Icon = step.icon;

                  return (
                    <div key={step.id} className="flex sm:flex-col items-center sm:justify-center gap-4 sm:gap-3 group">
                      <div 
                        className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 transition-all duration-500
                          ${isActive ? 'bg-primary text-white shadow-[0_0_20px_-5px_rgba(234,88,12,0.8)] scale-110' : 
                            isCompleted ? 'bg-primary text-white' : 'bg-background border-2 border-muted text-muted-foreground'}
                        `}
                      >
                        {isCompleted && !isActive ? (
                          <CheckCircle2 className="h-6 w-6" />
                        ) : (
                          <Icon className="h-5 w-5" />
                        )}
                      </div>
                      <div className="sm:text-center">
                        <p className={`font-medium transition-colors ${isActive ? 'text-foreground font-bold' : isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {step.label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-xl font-bold font-serif mb-6 border-b pb-4">Order Details</h2>
          
          <div className="space-y-4 mb-6">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start gap-4">
                <div>
                  <span className="font-bold text-primary mr-2">{item.qty}x</span>
                  <span className="font-medium">{item.menuItemName}</span>
                  {item.notes && <p className="text-sm text-muted-foreground mt-1 ml-6">{item.notes}</p>}
                </div>
                <span className="font-medium">${(item.price * item.qty).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="border-t pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>${order.subtotal?.toFixed(2) || (order.total * 0.87).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Taxes & Fees</span>
              <span>${(order.tax || 0 + (order.serviceFee || 0)).toFixed(2) || (order.total * 0.13).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg pt-2 mt-2 border-t">
              <span>Total Paid</span>
              <span className="text-primary">${order.total.toFixed(2)}</span>
            </div>
          </div>
          
          {order.tableNumber && (
            <div className="mt-6 bg-muted/50 p-4 rounded-xl flex items-center justify-between">
              <span className="text-muted-foreground font-medium">Table Number</span>
              <span className="text-xl font-bold">{order.tableNumber}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
