import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, ImageOff, Plus, Search, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import { createProduct, getCategories, getProducts, hideProduct, updateProduct, uploadImage } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { Modal } from "../components/Modal";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import type { Category, Product, ProductInput } from "../types";

const schema = z.object({
  name: z.string().trim().min(2, "Enter a product name."),
  description: z.string(),
  price: z.number().positive("Price must be greater than zero."),
  stock: z.number().int("Stock must be a whole number.").min(0, "Stock cannot be negative."),
  imageUrl: z.string(),
  categoryId: z.string(),
});
type FormValues = z.infer<typeof schema>;

function ProductEditor({ product, categories, onClose, onSaved }: {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [file, setFile] = useState<File>();
  const [uploadError, setUploadError] = useState<string>();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      price: product?.price ?? 0,
      stock: product?.stock ?? 0,
      imageUrl: product?.imageUrl ?? "",
      categoryId: product?.categoryId ? String(product.categoryId) : "",
    },
  });

  const chooseFile = (selected?: File) => {
    setUploadError(undefined);
    if (!selected) { setFile(undefined); return; }
    if (!(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].includes(selected.type))) {
      setUploadError("Choose a JPG, PNG, WEBP, HEIC or HEIF image.");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) { setUploadError("Image must be 5 MB or smaller."); return; }
    setFile(selected);
  };

  const submit = handleSubmit(async (values) => {
    try {
      const imageUrl = file ? await uploadImage(file) : values.imageUrl.trim() || null;
      const body: ProductInput = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        price: values.price,
        stock: values.stock,
        imageUrl,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
      };
      if (product) await updateProduct(product.id, body); else await createProduct(body);
      await onSaved();
      onClose();
    } catch (error) { setError("root", { message: error instanceof Error ? error.message : "Unable to save product." }); }
  });

  return <form className="product-form" onSubmit={submit} noValidate>{errors.root && <div className="notice notice--error form-full" role="alert">{errors.root.message}</div>}<div className="image-upload-card">{product?.imageUrl ? <img src={resolveMediaUrl(product.imageUrl)} alt="Current product" /> : <span><ImageOff /></span>}<label className="button button--secondary"><Upload /> {file ? "Change image" : "Choose image"}<input className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={(event) => chooseFile(event.target.files?.[0])} /></label>{file && <small>{file.name}</small>}{uploadError && <span className="field-error">{uploadError}</span>}<p>JPG, PNG, WEBP or HEIC. Maximum 5 MB.</p></div><div className="form-grid"><label className="form-full">Product name<input autoFocus {...register("name")} />{errors.name && <span className="field-error">{errors.name.message}</span>}</label><label>Price (₹)<input type="number" step="0.01" min="0" {...register("price", { valueAsNumber: true })} />{errors.price && <span className="field-error">{errors.price.message}</span>}</label><label>Stock quantity<input type="number" step="1" min="0" {...register("stock", { valueAsNumber: true })} />{errors.stock && <span className="field-error">{errors.stock.message}</span>}</label><label className="form-full">Category<select {...register("categoryId")}><option value="">No category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label className="form-full">Description<textarea rows={4} {...register("description")} /></label><input type="hidden" {...register("imageUrl")} /></div><div className="modal-actions form-full"><button className="button button--secondary" type="button" onClick={onClose}>Cancel</button><button className="button button--primary" disabled={isSubmitting || Boolean(uploadError)}>{isSubmitting ? "Saving product…" : product ? "Save changes" : "Create product"}</button></div></form>;
}

export function ProductsPage() {
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const categoryId = Number(searchParams.get("category")) || undefined;
  const page = Math.max(0, Number(searchParams.get("page")) || 0);
  const [search, setSearch] = useState(query);
  const [editing, setEditing] = useState<Product | null | undefined>();
  const products = useQuery({ queryKey: ["products", query, categoryId, page], queryFn: () => getProducts({ q: query, categoryId, page }) });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const hide = useMutation({
    mutationFn: hideProduct,
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["products"] }); await client.invalidateQueries({ queryKey: ["dashboard"] }); },
  });

  const setFilters = (values: { q?: string; category?: number; page?: number }) => {
    const next = new URLSearchParams();
    const nextQuery = values.q ?? query;
    const nextCategory = values.category === undefined ? categoryId : values.category || undefined;
    const nextPage = values.page ?? 0;
    if (nextQuery.trim()) next.set("q", nextQuery.trim());
    if (nextCategory) next.set("category", String(nextCategory));
    if (nextPage > 0) next.set("page", String(nextPage));
    setSearchParams(next);
  };
  const submitSearch = (event: FormEvent) => { event.preventDefault(); setFilters({ q: search, page: 0 }); };
  const saved = async () => { await Promise.all([client.invalidateQueries({ queryKey: ["products"] }), client.invalidateQueries({ queryKey: ["dashboard"] })]); };

  return <section><div className="page-toolbar"><div><span className="eyebrow">Catalog control</span><h2>Products & inventory</h2><p>Update pricing, stock, images and customer visibility.</p></div><button className="button button--primary" type="button" onClick={() => setEditing(null)}><Plus /> Add product</button></div><div className="filter-bar"><form className="search-box" role="search" onSubmit={submitSearch}><Search /><input aria-label="Search products" placeholder="Search products…" value={search} onChange={(event) => setSearch(event.target.value)} /><button className="button button--secondary" type="submit">Search</button></form><label className="select-filter"><span className="visually-hidden">Filter by category</span><select value={categoryId ?? ""} onChange={(event) => setFilters({ category: Number(event.target.value), page: 0 })}><option value="">All categories</option>{categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label></div>{hide.error && <div className="notice notice--error" role="alert">{hide.error.message}</div>}{products.isPending || categories.isPending ? <LoadingState label="Loading inventory…" /> : products.isError || categories.isError ? <ErrorState message={(products.error ?? categories.error)?.message ?? "Unable to load inventory."} retry={() => { void products.refetch(); void categories.refetch(); }} /> : !products.data.content.length ? <EmptyState title="No products found" message="Change the filters or add a product." /> : <><div className="product-admin-grid">{products.data.content.map((product) => <article className="product-admin-card" key={product.id}><div className="product-admin-image">{product.imageUrl ? <img src={resolveMediaUrl(product.imageUrl)} alt="" /> : <ImageOff />}{product.stock === 0 && <span>Out of stock</span>}</div><div className="product-admin-info"><small>{product.categoryName ?? "Uncategorized"}</small><h3>{product.name}</h3><p>{product.description || "No description"}</p><div><strong>{formatMoney(product.price)}</strong><span className={product.stock <= 5 ? "stock stock--low" : "stock"}>{product.stock} in stock</span></div></div><div className="product-admin-actions"><button className="button button--secondary button--small" type="button" onClick={() => setEditing(product)}><Edit3 /> Edit</button><button className="button button--danger-ghost button--small" type="button" disabled={hide.isPending} onClick={() => { if (window.confirm(`Hide ${product.name} from customers?`)) hide.mutate(product.id); }}><Trash2 /> Hide</button></div></article>)}</div>{products.data.totalPages > 1 && <nav className="pagination" aria-label="Product pages"><button className="button button--secondary" disabled={products.data.first} onClick={() => setFilters({ page: page - 1 })}>Previous</button><span>Page {page + 1} of {products.data.totalPages}</span><button className="button button--secondary" disabled={products.data.last} onClick={() => setFilters({ page: page + 1 })}>Next</button></nav>}</>}{editing !== undefined && categories.data && <Modal title={editing ? `Edit ${editing.name}` : "Add product"} onClose={() => setEditing(undefined)} wide><ProductEditor key={editing?.id ?? "new"} product={editing} categories={categories.data} onClose={() => setEditing(undefined)} onSaved={saved} /></Modal>}</section>;
}
