import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthStore } from "@/store/auth";

import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout/AppLayout";
import Login from "@/pages/login";
import CmsAnalytics from "@/pages/cms/analytics";
import CmsStores from "@/pages/cms/stores";
import StoreAnalytics from "@/pages/store/analytics";
import StoreCategories from "@/pages/store/categories";
import StoreProducts from "@/pages/store/products";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({
  component: Component,
  allowedRoles,
}: {
  component: React.ComponentType;
  allowedRoles: string[];
}) {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) return <Redirect to="/login" />;
  if (user && !allowedRoles.includes(user.role)) {
    return <Redirect to={user.role === "cms_admin" ? "/cms/analytics" : "/store/analytics"} />;
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <Switch>
      <Route path="/login">
        {isAuthenticated ? (
          <Redirect to={user?.role === "cms_admin" ? "/cms/analytics" : "/store/analytics"} />
        ) : (
          <Login />
        )}
      </Route>

      <Route path="/cms/analytics">
        <ProtectedRoute component={CmsAnalytics} allowedRoles={["cms_admin"]} />
      </Route>
      <Route path="/cms/stores">
        <ProtectedRoute component={CmsStores} allowedRoles={["cms_admin"]} />
      </Route>

      <Route path="/store/analytics">
        <ProtectedRoute component={StoreAnalytics} allowedRoles={["store_admin"]} />
      </Route>
      <Route path="/store/categories">
        <ProtectedRoute component={StoreCategories} allowedRoles={["store_admin"]} />
      </Route>
      <Route path="/store/products">
        <ProtectedRoute component={StoreProducts} allowedRoles={["store_admin"]} />
      </Route>

      <Route path="/">
        <Redirect to="/login" />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
