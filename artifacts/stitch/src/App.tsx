import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import { CartProvider } from "@/context/CartContext";
import { useGetMe } from "@workspace/api-client-react";

import Home from "@/pages/home";
import Menu from "@/pages/menu";
import Cart from "@/pages/cart";
import Checkout from "@/pages/checkout";
import OrderTracking from "@/pages/order-tracking";
import Seats from "@/pages/seats";
import Rewards from "@/pages/rewards";
import Profile from "@/pages/profile";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import StaffOrders from "@/pages/staff/orders";
import StaffHistory from "@/pages/staff/history";
import StaffShifts from "@/pages/staff/shifts";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminInventory from "@/pages/admin/inventory";
import AdminFinancial from "@/pages/admin/financial";
import WaiterDashboard from "@/pages/waiter/dashboard";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function RoleGate({
  allowedRoles,
  children,
}: {
  allowedRoles: string[];
  children: React.ReactNode;
}) {
  const [, setLocation] = useLocation();
  const { data: user, isLoading } = useGetMe({
    query: {
      enabled: typeof window !== "undefined" && !!localStorage.getItem("stitch_token"),
    },
  });

  if (isLoading) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  if (!allowedRoles.includes(user.role)) {
    setLocation("/");
    return null;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/menu" component={Menu} />
        <Route path="/cart" component={Cart} />
        <Route path="/checkout" component={Checkout} />
        <Route path="/orders/:id" component={OrderTracking} />
        <Route path="/seats" component={Seats} />
        <Route path="/rewards" component={Rewards} />
        <Route path="/profile" component={Profile} />
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />

        <Route path="/staff/orders">
          <RoleGate allowedRoles={["kitchen", "staff", "admin"]}>
            <StaffOrders />
          </RoleGate>
        </Route>
        <Route path="/staff/history">
          <RoleGate allowedRoles={["kitchen", "staff", "admin"]}>
            <StaffHistory />
          </RoleGate>
        </Route>
        <Route path="/staff/shifts">
          <RoleGate allowedRoles={["kitchen", "staff", "admin"]}>
            <StaffShifts />
          </RoleGate>
        </Route>

        <Route path="/waiter/dashboard">
          <RoleGate allowedRoles={["waiter", "admin"]}>
            <WaiterDashboard />
          </RoleGate>
        </Route>

        <Route path="/admin/dashboard">
          <RoleGate allowedRoles={["admin"]}>
            <AdminDashboard />
          </RoleGate>
        </Route>
        <Route path="/admin/inventory">
          <RoleGate allowedRoles={["admin"]}>
            <AdminInventory />
          </RoleGate>
        </Route>
        <Route path="/admin/financial">
          <RoleGate allowedRoles={["admin"]}>
            <AdminFinancial />
          </RoleGate>
        </Route>
        <Route path="/admin/seats">
          <RoleGate allowedRoles={["admin"]}>
            <Seats />
          </RoleGate>
        </Route>

        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster position="top-center" richColors />
        </TooltipProvider>
      </CartProvider>
    </QueryClientProvider>
  );
}

export default App;
