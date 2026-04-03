import { useGetAnalyticsOverview, useGetPeakHours, useGetTopItems } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, ShoppingBag, Users, AlertTriangle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";

export default function AdminDashboard() {
  const { data: overview, isLoading: isOverviewLoading } = useGetAnalyticsOverview();
  const { data: topItems = [] } = useGetTopItems();
  const { data: peakHours = [] } = useGetPeakHours();

  if (isOverviewLoading) {
    return <div className="p-10">Loading dashboard...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl animate-in fade-in">
      <h1 className="text-3xl font-bold font-serif mb-8">Executive Dashboard</h1>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-l-4 border-l-primary shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Today's Revenue</p>
                <h3 className="text-3xl font-bold">${overview?.totalSalesToday?.toFixed(2) || '0.00'}</h3>
              </div>
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            {overview?.revenueGrowth && (
              <p className={`text-sm mt-4 flex items-center ${overview.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                <TrendingUp className={`h-4 w-4 mr-1 ${overview.revenueGrowth < 0 ? 'rotate-180' : ''}`} />
                {Math.abs(overview.revenueGrowth)}% from yesterday
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Orders Today</p>
                <h3 className="text-3xl font-bold">{overview?.totalOrdersToday || 0}</h3>
              </div>
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                <ShoppingBag className="h-5 w-5" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Avg value: ${overview?.avgOrderValue?.toFixed(2) || '0.00'}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Customers</p>
                <h3 className="text-3xl font-bold">{overview?.totalCustomers || 0}</h3>
              </div>
              <div className="h-10 w-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                <Users className="h-5 w-5" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              {overview?.activeStaff || 0} staff currently active
            </p>
          </CardContent>
        </Card>

        <Card className={`shadow-sm ${overview?.lowStockCount && overview.lowStockCount > 0 ? 'border-l-4 border-l-destructive' : ''}`}>
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Inventory Alerts</p>
                <h3 className="text-3xl font-bold">{overview?.lowStockCount || 0}</h3>
              </div>
              <div className={`h-10 w-10 rounded-full flex items-center justify-center ${overview?.lowStockCount && overview.lowStockCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                <AlertTriangle className="h-5 w-5" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Items below minimum threshold
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Peak Hours Chart */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Orders by Hour (Today)</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakHours}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: 'rgba(0,0,0,0.05)'}}
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="orders" radius={[4, 4, 0, 0]}>
                  {peakHours.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.orders > 10 ? 'hsl(var(--primary))' : 'hsl(var(--primary)/0.6)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Items */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Top Selling Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {topItems.slice(0, 5).map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden shrink-0">
                      <img src={item.image || "/images/menu-pasta.png"} alt={item.name} className="h-full w-full object-cover" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm leading-none mb-1">{item.name}</h4>
                      <p className="text-xs text-muted-foreground">{item.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">${item.revenue.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{item.totalOrders} ordered</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
