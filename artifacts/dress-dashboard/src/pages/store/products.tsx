import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListProducts,
  useListCategories,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useUpdateProductStatus,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import type { Product } from "@workspace/api-client-react";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, X, Search } from "lucide-react";

const STATUS_COLORS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  available: "default",
  rented: "secondary",
  maintenance: "outline",
};

const productFormSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  name: z.string().min(1, "Name is required"),
  price: z.coerce.number().nonnegative("Price must be positive"),
  rentalPrice: z.coerce.number().nonnegative("Rental price must be positive"),
  sizes: z.array(z.string()).default([]),
  description: z.string().default(""),
  images: z.array(z.string()).default([]),
  status: z.enum(["available", "rented", "maintenance"]).default("available"),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function StoreProducts() {
  const { user } = useAuthStore();
  const storeId = user?.storeId ?? "";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [newSize, setNewSize] = useState("");
  const [newImage, setNewImage] = useState("");

  const listParams = {
    page,
    limit: 10,
    ...(categoryFilter ? { categoryId: categoryFilter } : {}),
    ...(statusFilter ? { status: statusFilter as "available" | "rented" | "maintenance" } : {}),
    ...(search ? { search } : {}),
  };

  const { data, isLoading } = useListProducts(storeId, listParams, {
    query: { enabled: !!storeId },
  });
  const { data: categoriesData } = useListCategories(storeId, {}, {
    query: { enabled: !!storeId },
  });

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();
  const statusMutation = useUpdateProductStatus();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      categoryId: "",
      name: "",
      price: 0,
      rentalPrice: 0,
      sizes: [],
      description: "",
      images: [],
      status: "available",
    },
  });

  const categories = categoriesData?.data ?? [];
  const products = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 10);

  const invalidateProducts = () => {
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey(storeId) });
  };

  const openCreate = () => {
    form.reset({
      categoryId: "",
      name: "",
      price: 0,
      rentalPrice: 0,
      sizes: [],
      description: "",
      images: [],
      status: "available",
    });
    setEditingProduct(null);
    setShowForm(true);
  };

  const openEdit = (product: Product) => {
    form.reset({
      categoryId: product.categoryId,
      name: product.name,
      price: product.price,
      rentalPrice: product.rentalPrice,
      sizes: product.sizes,
      description: product.description,
      images: product.images,
      status: product.status,
    });
    setEditingProduct(product);
    setShowForm(true);
  };

  const onSubmit = (values: ProductFormValues) => {
    if (editingProduct) {
      updateMutation.mutate(
        { storeId, productId: editingProduct.id, data: values },
        {
          onSuccess: () => {
            toast({ title: "Product updated" });
            setShowForm(false);
            invalidateProducts();
          },
          onError: () => toast({ title: "Failed to update product", variant: "destructive" }),
        }
      );
    } else {
      createMutation.mutate(
        { storeId, data: values },
        {
          onSuccess: () => {
            toast({ title: "Product created" });
            setShowForm(false);
            invalidateProducts();
          },
          onError: () => toast({ title: "Failed to create product", variant: "destructive" }),
        }
      );
    }
  };

  const handleDelete = () => {
    if (!deleteProduct) return;
    deleteMutation.mutate(
      { storeId, productId: deleteProduct.id },
      {
        onSuccess: () => {
          toast({ title: "Product deleted" });
          setDeleteProduct(null);
          invalidateProducts();
        },
        onError: () => toast({ title: "Failed to delete product", variant: "destructive" }),
      }
    );
  };

  const handleStatusChange = (product: Product, status: "available" | "rented" | "maintenance") => {
    statusMutation.mutate(
      { storeId, productId: product.id, data: { status } },
      {
        onSuccess: () => {
          toast({ title: `Status updated to ${status}` });
          invalidateProducts();
        },
        onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
      }
    );
  };

  const addSize = () => {
    const trimmed = newSize.trim().toUpperCase();
    if (!trimmed) return;
    const current = form.getValues("sizes");
    if (!current.includes(trimmed)) {
      form.setValue("sizes", [...current, trimmed]);
    }
    setNewSize("");
  };

  const removeSize = (size: string) => {
    form.setValue("sizes", form.getValues("sizes").filter(s => s !== size));
  };

  const addImage = () => {
    const trimmed = newImage.trim();
    if (!trimmed) return;
    const current = form.getValues("images");
    form.setValue("images", [...current, trimmed]);
    setNewImage("");
  };

  const removeImage = (index: number) => {
    const current = form.getValues("images");
    form.setValue("images", current.filter((_, i) => i !== index));
  };

  const getCategoryName = (categoryId: string) =>
    categories.find(c => c.id === categoryId)?.name ?? "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-primary tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage every piece in your boutique collection.</p>
        </div>
        <Button onClick={openCreate} className="gap-2" data-testid="button-add-product">
          <Plus className="h-4 w-4" />
          Add Dress
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center gap-3 pb-4">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search dresses..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="max-w-xs"
              data-testid="input-search-product"
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="w-44" data-testid="select-category-filter">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="w-36" data-testid="select-status-filter">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="rented">Rented</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thumbnail</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Rental</TableHead>
                <TableHead>Sizes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    No dresses in inventory yet. Add your first piece above.
                  </TableCell>
                </TableRow>
              ) : products.map((product) => (
                <TableRow key={product.id} data-testid={`row-product-${product.id}`}>
                  <TableCell>
                    {product.images[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-12 h-14 object-cover rounded-md border border-border"
                      />
                    ) : (
                      <div className="w-12 h-14 rounded-md bg-secondary flex items-center justify-center text-muted-foreground text-xs">
                        No img
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{getCategoryName(product.categoryId)}</TableCell>
                  <TableCell className="font-medium">${product.price.toLocaleString()}</TableCell>
                  <TableCell className="text-muted-foreground">${product.rentalPrice}/day</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {product.sizes.slice(0, 3).map(s => (
                        <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                      ))}
                      {product.sizes.length > 3 && (
                        <Badge variant="outline" className="text-xs">+{product.sizes.length - 3}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={product.status}
                      onValueChange={(v) => handleStatusChange(product, v as "available" | "rented" | "maintenance")}
                    >
                      <SelectTrigger className="w-32 h-7 text-xs" data-testid={`select-status-${product.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="rented">Rented</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(product)} data-testid={`button-edit-${product.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteProduct(product)} data-testid={`button-delete-${product.id}`}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
              <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Product Form Modal */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-primary">
              {editingProduct ? "Edit Dress" : "Add New Dress"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input placeholder="Midnight Velvet Gown" {...field} data-testid="input-product-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="categoryId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-product-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="status" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-product-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="rented">Rented</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Purchase Price ($)</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} data-testid="input-product-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="rentalPrice" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rental Price ($/day)</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} data-testid="input-product-rental-price" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Description</FormLabel>
                    <FormControl><Input placeholder="Describe the dress..." {...field} data-testid="input-product-description" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {/* Sizes */}
              <FormField control={form.control} name="sizes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Sizes</FormLabel>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {field.value.map(size => (
                      <Badge key={size} variant="secondary" className="gap-1">
                        {size}
                        <button type="button" onClick={() => removeSize(size)} className="ml-1">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="XS, S, M, L, XL..."
                      value={newSize}
                      onChange={e => setNewSize(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSize(); } }}
                      className="max-w-xs"
                      data-testid="input-add-size"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={addSize}>Add</Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )} />

              {/* Images */}
              <FormField control={form.control} name="images" render={({ field }) => (
                <FormItem>
                  <FormLabel>Images (URLs)</FormLabel>
                  <div className="space-y-2 mb-2">
                    {field.value.map((url, index) => (
                      <div key={index} className="flex items-center gap-2">
                        {url && (
                          <img src={url} alt="" className="w-10 h-10 object-cover rounded border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        )}
                        <span className="text-sm text-muted-foreground flex-1 truncate">{url}</span>
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeImage(index)}>
                          <X className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="https://..."
                      value={newImage}
                      onChange={e => setNewImage(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addImage(); } }}
                      data-testid="input-add-image"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={addImage}>Add</Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )} />

              <DialogFooter className="gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit-product">
                  {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : (editingProduct ? "Update Dress" : "Add Dress")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteProduct} onOpenChange={() => setDeleteProduct(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Dress</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove <strong>{deleteProduct?.name}</strong> from inventory?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
