import {
  useGetStoreAnalytics,
  useGetCategoryDistribution,
  useGetInventoryStatus,
} from "@workspace/api-client-react";
import { useAuthStore } from "@/store/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { ShirtIcon, Tag, Calendar, Clock, DollarSign, CheckCircle } from "lucide-react";

const CHART_COLORS = [
  "hsl(20, 21%, 46%)",
  "hsl(16, 41%, 74%)",
  "hsl(25, 36%, 86%)",
  "hsl(27, 13%, 31%)",
  "hsl(20, 37%, 66%)",
];

export default function StoreAnalytics() {
  const { user } = useAuthStore();
  const storeId = user?.storeId ?? "";

  const { data: analytics, isLoading: analyticsLoading } = useGetStoreAnalytics(storeId, {
    query: { enabled: !!storeId },
  });
  const { data: categoryDist, isLoading: catLoading } = useGetCategoryDistribution(storeId, {
    query: { enabled: !!storeId },
  });
  const { data: inventoryStatus, isLoading: invLoading } = useGetInventoryStatus(storeId, {
    query: { enabled: !!storeId },
  });

  const inventoryData = inventoryStatus
    ? [
        { name: "Available", value: inventoryStatus.available, fill: "hsl(20, 21%, 46%)" },
        { name: "Rented", value: inventoryStatus.rented, fill: "hsl(16, 41%, 74%)" },
        { name: "Maintenance", value: inventoryStatus.maintenance, fill: "hsl(27, 13%, 31%)" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif text-primary tracking-tight">Store Overview</h1>
        <p className="text-muted-foreground mt-1">Performance and inventory metrics for your boutique.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Dresses" value={analytics?.totalDresses ?? 0} icon={<ShirtIcon className="h-4 w-4 text-primary" />} loading={analyticsLoading} />
        <StatCard title="Categories" value={analytics?.totalCategories ?? 0} icon={<Tag className="h-4 w-4 text-primary" />} loading={analyticsLoading} />
        <StatCard title="Rental Requests" value={analytics?.rentalRequests ?? 0} icon={<Calendar className="h-4 w-4 text-primary" />} loading={analyticsLoading} />
        <StatCard title="Pending Requests" value={analytics?.pendingRequests ?? 0} icon={<Clock className="h-4 w-4 text-primary" />} loading={analyticsLoading} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Available" value={analytics?.availableCount ?? 0} icon={<CheckCircle className="h-4 w-4 text-primary" />} loading={analyticsLoading} />
        <StatCard title="Rented" value={analytics?.rentedCount ?? 0} icon={<Calendar className="h-4 w-4 text-primary" />} loading={analyticsLoading} />
        <StatCard title="Total Revenue" value={`$${(analytics?.totalRevenue ?? 0).toLocaleString()}`} icon={<DollarSign className="h-4 w-4 text-primary" />} loading={analyticsLoading} isString />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Category Distribution Pie */}
        <Card>
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {catLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryDist ?? []}
                      dataKey="productCount"
                      nameKey="categoryName"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ categoryName, percentage }) => `${categoryName} ${percentage.toFixed(0)}%`}
                      labelLine={false}
                    >
                      {(categoryDist ?? []).map((_, index) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                      formatter={(value: number, name: string) => [value, name]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Inventory Status Bar */}
        <Card>
          <CardHeader>
            <CardTitle>Inventory Status</CardTitle>
          </CardHeader>
          <CardContent>
            {invLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={inventoryData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {inventoryData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Bar>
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

function StatCard({
  title,
  value,
  icon,
  loading,
  isString,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  loading: boolean;
  isString?: boolean;
}) {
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
          <div className="text-2xl font-bold">{isString ? value : value.toLocaleString()}</div>
        )}
      </CardContent>
    </Card>
  );
}
