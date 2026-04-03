import { useGetFinancialAnalytics } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from "recharts";
import { DollarSign, CreditCard, Banknote, ShieldCheck } from "lucide-react";
import { useState } from "react";

export default function AdminFinancial() {
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");
  const { data, isLoading } = useGetFinancialAnalytics({ period });

  if (isLoading) return <div className="p-10">Loading financial data...</div>;
  if (!data) return null;

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl animate-in fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-serif">Financial Overview</h1>
          <p className="text-muted-foreground">Revenue analysis and payment breakdown</p>
        </div>
        
        <div className="flex rounded-md shadow-sm">
          <Button 
            variant={period === "daily" ? "default" : "outline"} 
            className="rounded-r-none"
            onClick={() => setPeriod("daily")}
          >
            Daily
          </Button>
          <Button 
            variant={period === "weekly" ? "default" : "outline"} 
            className="rounded-none border-l-0"
            onClick={() => setPeriod("weekly")}
          >
            Weekly
          </Button>
          <Button 
            variant={period === "monthly" ? "default" : "outline"} 
            className="rounded-l-none border-l-0"
            onClick={() => setPeriod("monthly")}
          >
            Monthly
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <Card className="bg-card shadow-sm">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Revenue ({period})</p>
            <h3 className="text-4xl font-bold font-serif">${data.totalRevenue.toFixed(2)}</h3>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Orders</p>
            <h3 className="text-4xl font-bold font-serif">{data.totalOrders}</h3>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Avg Order Value</p>
            <h3 className="text-4xl font-bold font-serif">${data.avgOrderValue.toFixed(2)}</h3>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} tickFormatter={(value) => `$${value}`} />
                <Tooltip contentStyle={{borderRadius: '8px'}} formatter={(value) => [`$${value}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {data.paymentBreakdown.map((method, idx) => {
                const percentage = (method.amount / data.totalRevenue) * 100;
                
                let Icon = CreditCard;
                let colorClass = "text-blue-500 bg-blue-500/10";
                let barClass = "bg-blue-500";
                
                if (method.method === 'cash') {
                  Icon = Banknote;
                  colorClass = "text-green-500 bg-green-500/10";
                  barClass = "bg-green-500";
                } else if (method.method === 'upi') {
                  Icon = ShieldCheck;
                  colorClass = "text-purple-500 bg-purple-500/10";
                  barClass = "bg-purple-500";
                }

                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${colorClass}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium capitalize">{method.method}</p>
                          <p className="text-xs text-muted-foreground">{method.count} orders</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">${method.amount.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">{percentage.toFixed(1)}%</p>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div className={`h-full ${barClass}`} style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
