import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  const loginMutation = useLogin();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    loginMutation.mutate(
      { data },
      {
        onSuccess: (response) => {
          setAuth(response.user, response.token);
          if (response.user.role === "cms_admin") {
            setLocation("/cms/analytics");
          } else {
            setLocation("/store/analytics");
          }
        },
        onError: (error) => {
          toast({
            title: "Login Failed",
            description: error.error?.message || "An error occurred during login.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border shadow-lg">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-serif tracking-tight text-primary">Atelier</CardTitle>
          <CardDescription className="text-muted-foreground">
            Sign in to manage your boutique
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="name@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </Form>

          <div className="mt-8 space-y-4 text-sm text-muted-foreground bg-secondary/30 p-4 rounded-lg">
            <p className="font-medium text-foreground">Demo Credentials:</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-medium">CMS Admin</p>
                <p>cms@demo.com</p>
                <p>password123</p>
              </div>
              <div>
                <p className="font-medium">Store Admin</p>
                <p>store@demo.com</p>
                <p>password123</p>
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => {
                form.setValue("email", "cms@demo.com");
                form.setValue("password", "password123");
              }}>Fill CMS</Button>
              <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => {
                form.setValue("email", "store@demo.com");
                form.setValue("password", "password123");
              }}>Fill Store</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
