import { useState } from "react";
import { format, subDays } from "date-fns";
import {
  useGetGlobalAnalytics,
  useGetGlobalMonthlyTrends,
  useGetTopStores,
} from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Store, Tag, ShoppingBag, DollarSign, Activity } from "lucide-react";
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from "recharts";

export default function CmsAnalytics() {
  // Hardcoded for demo purposes as we don't have a date picker yet
  const [dateRange] = useState({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  const { data: analytics, isLoading: analyticsLoading } = useGetGlobalAnalytics({
    startDate: dateRange.from.toISOString(),
    endDate: dateRange.to.toISOString(),
  });

  const { data: trends, isLoading: trendsLoading } = useGetGlobalMonthlyTrends();
  const { data: topStores, isLoading: topStoresLoading } = useGetTopStores();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-primary tracking-tight">Global Overview</h1>
          <p className="text-muted-foreground mt-1">Network performance and metrics across all boutiques.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Revenue"
          value={analytics?.totalRevenue ? `$${analytics.totalRevenue.toLocaleString()}` : "$0"}
          icon={<DollarSign className="h-4 w-4 text-primary" />}
          loading={analyticsLoading}
        />
        <StatCard
          title="Total Stores"
          value={analytics?.totalStores.toString() || "0"}
          icon={<Store className="h-4 w-4 text-primary" />}
          loading={analyticsLoading}
        />
        <StatCard
          title="Active Stores"
          value={analytics?.activeStores.toString() || "0"}
          icon={<Activity className="h-4 w-4 text-primary" />}
          loading={analyticsLoading}
        />
        <StatCard
          title="Active Products"
          value={analytics?.activeProducts.toString() || "0"}
          icon={<Tag className="h-4 w-4 text-primary" />}
          loading={analyticsLoading}
        />
        <StatCard
          title="Rental/Purchase Ratio"
          value={analytics?.rentalPurchaseRatio ? `${analytics.rentalPurchaseRatio.toFixed(2)}` : "0"}
          icon={<ShoppingBag className="h-4 w-4 text-primary" />}
          loading={analyticsLoading}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Trends Chart */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Revenue Trends</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            {trendsLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trends || []} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                      formatter={(value: number) => [`$${value}`, 'Revenue']}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Stores Chart */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Top Performing Stores</CardTitle>
          </CardHeader>
          <CardContent>
            {topStoresLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topStores || []} layout="vertical" margin={{ top: 5, right: 10, left: 40, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis dataKey="storeName" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{fill: 'hsl(var(--muted))'}}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                    />
                    <Bar dataKey="revenue" fill="hsl(var(--sidebar-accent))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, loading }: { title: string; value: string; icon: React.ReactNode; loading: boolean }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
      </CardContent>
    </Card>
  );
}
