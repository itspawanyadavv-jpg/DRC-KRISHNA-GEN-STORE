import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, ImageOff, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import {
  createProduct,
  getCategories,
  getProducts,
  hideProduct,
  updateProduct,
  uploadImage,
} from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { Modal } from "../components/Modal";
import { resolveMediaUrl } from "../lib/api";
import { formatMoney } from "../lib/format";
import type { Category, Product, ProductInput } from "../types";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/x-png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/gif",
]);
const ALLOWED_EXTENSION_PATTERN = /\.(jpe?g|png|webp|heic|heif|gif)$/i;

function isSupportedImageFile(file: File): boolean {
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  if (ALLOWED_MIME_TYPES.has(mime)) return true;
  if (!mime || mime === "application/octet-stream") {
    return ALLOWED_EXTENSION_PATTERN.test(file.name.trim());
  }
  return false;
}

const schema = z.object({
  name: z.string().trim().min(2, "Enter a product name."),
  description: z.string(),
  price: z
    .number({ error: "Enter a valid price." })
    .refine((value) => Number.isFinite(value) && value > 0, "Price must be greater than zero."),
  mrp: z.number().optional().nullable(),
  stock: z
    .number({ error: "Enter stock quantity." })
    .refine((value) => Number.isInteger(value) && value >= 0, "Stock must be a whole number (0 or more)."),
  unit: z.string(),
  imageUrl: z.string(),
  categoryId: z.string(),
});
type FormValues = z.infer<typeof schema>;

function ProductEditor({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [file, setFile] = useState<File>();
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string>();
  const [uploadError, setUploadError] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      price: product?.price ?? undefined,
      mrp: product?.mrp ?? undefined,
      stock: product?.stock ?? 0,
      unit: product?.unit ?? "pcs",
      imageUrl: product?.imageUrl ?? "",
      categoryId: product?.categoryId ? String(product.categoryId) : "",
    },
  });

  const currentImageUrl = watch("imageUrl");

  useEffect(() => {
    if (!file) {
      setPreviewObjectUrl(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewObjectUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const chooseFile = (selected?: File) => {
    setUploadError(undefined);
    if (!selected) {
      setFile(undefined);
      return;
    }
    if (!isSupportedImageFile(selected)) {
      setUploadError("Choose a JPG, PNG, WEBP, GIF or HEIC image.");
      return;
    }
    if (selected.size > MAX_IMAGE_BYTES) {
      setUploadError("Image must be 10 MB or smaller.");
      return;
    }
    setFile(selected);
  };

  const clearImage = () => {
    setFile(undefined);
    setUploadError(undefined);
    setValue("imageUrl", "");
  };

  const submit = handleSubmit(async (values) => {
    try {
      const imageUrl = file ? await uploadImage(file) : values.imageUrl.trim() || null;
      const body: ProductInput = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        price: values.price,
        mrp: values.mrp && Number.isFinite(values.mrp) && values.mrp > values.price ? values.mrp : null,
        stock: values.stock,
        unit: values.unit.trim() || "pcs",
        imageUrl,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
      };
      if (product) {
        await updateProduct(product.id, body);
        await onSaved(`Updated "${body.name}".`);
      } else {
        await createProduct(body);
        await onSaved(`Added "${body.name}" to the store catalog.`);
      }
      onClose();
    } catch (error) {
      setError("root", {
        message: error instanceof Error ? error.message : "Unable to save product.",
      });
    }
  });

  const displayedPreview = previewObjectUrl || resolveMediaUrl(currentImageUrl?.trim());

  return (
    <form className="product-form" onSubmit={submit} noValidate>
      {errors.root && (
        <div className="notice notice--error form-full" role="alert">
          {errors.root.message}
        </div>
      )}
      <div className="image-upload-card">
        {displayedPreview ? (
          <img src={displayedPreview} alt="Product preview" />
        ) : (
          <span>
            <ImageOff />
          </span>
        )}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <label className="button button--secondary">
            <Upload /> {file || currentImageUrl ? "Change image" : "Choose image"}
            <input
              className="visually-hidden"
              type="file"
              accept="image/*,.heic,.heif"
              onChange={(event) => {
                chooseFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {(file || currentImageUrl) && (
            <button
              type="button"
              className="button button--danger-ghost button--small"
              onClick={clearImage}
            >
              <X size={16} /> Remove image
            </button>
          )}
        </div>
        {file && <small>Selected: {file.name}</small>}
        {uploadError && <span className="field-error">{uploadError}</span>}
        <p>JPG, PNG, WEBP, GIF or HEIC. Maximum 10 MB.</p>
      </div>
      <div className="form-grid">
        <label className="form-full">
          Product name
          <input autoFocus placeholder="e.g. Colgate Strong Teeth 200 g" {...register("name")} />
          {errors.name && <span className="field-error">{errors.name.message}</span>}
        </label>
        <label>
          Selling Price (₹)
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="99"
            {...register("price", {
              setValueAs: (value) => (value === "" || value === null || value === undefined ? NaN : Number(value)),
            })}
          />
          {errors.price && <span className="field-error">{errors.price.message}</span>}
        </label>
        <label>
          Original MRP (₹, optional)
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="120"
            {...register("mrp", {
              setValueAs: (value) => (value === "" || value === null || value === undefined ? null : Number(value)),
            })}
          />
        </label>
        <label>
          Stock quantity
          <input
            type="number"
            step="1"
            min="0"
            {...register("stock", {
              setValueAs: (value) => (value === "" || value === null || value === undefined ? NaN : Number(value)),
            })}
          />
          {errors.stock && <span className="field-error">{errors.stock.message}</span>}
        </label>
        <label>
          Unit
          <input placeholder="e.g. pcs, 1 kg, 500 g, packet" {...register("unit")} />
        </label>
        <label>
          Category
          <select {...register("categoryId")}>
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="form-full">
          Image URL (optional — auto-filled when uploading a file)
          <input
            type="url"
            placeholder="https://... or upload an image above"
            {...register("imageUrl")}
          />
        </label>
        <label className="form-full">
          Description
          <textarea rows={3} placeholder="Brand, pack size, freshness details..." {...register("description")} />
        </label>
      </div>
      <div className="modal-actions form-full">
        <button className="button button--secondary" type="button" onClick={onClose}>
          Cancel
        </button>
        <button className="button button--primary" disabled={isSubmitting || Boolean(uploadError)}>
          {isSubmitting ? "Saving product…" : product ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}

export function ProductsPage() {
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const categoryId = Number(searchParams.get("category")) || undefined;
  const page = Math.max(0, Number(searchParams.get("page")) || 0);
  const sort = searchParams.get("sort") === "newest" ? "newest" : "name";
  const [search, setSearch] = useState(query);
  const [editing, setEditing] = useState<Product | null | undefined>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    setSearch(query);
  }, [query]);

  const products = useQuery({
    queryKey: ["products", query, categoryId, page, sort],
    queryFn: () => getProducts({ q: query, categoryId, page, sort }),
  });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const hide = useMutation({
    mutationFn: hideProduct,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["products"] }),
        client.invalidateQueries({ queryKey: ["dashboard"] }),
        client.invalidateQueries({ queryKey: ["inventory-products"] }),
        client.invalidateQueries({ queryKey: ["inventory-summary"] }),
      ]);
    },
  });

  const setFilters = (values: { q?: string; category?: number; page?: number; sort?: "name" | "newest" }) => {
    const next = new URLSearchParams();
    const nextQuery = values.q ?? query;
    const nextCategory = values.category === undefined ? categoryId : values.category || undefined;
    const nextPage = values.page ?? 0;
    const nextSort = values.sort ?? sort;
    if (nextQuery.trim()) next.set("q", nextQuery.trim());
    if (nextCategory) next.set("category", String(nextCategory));
    if (nextPage > 0) next.set("page", String(nextPage));
    if (nextSort === "newest") next.set("sort", "newest");
    setSearchParams(next);
  };
  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setFilters({ q: search, page: 0 });
  };
  const saved = async (message: string) => {
    setNotice(message);
    await Promise.all([
      client.invalidateQueries({ queryKey: ["products"] }),
      client.invalidateQueries({ queryKey: ["dashboard"] }),
      client.invalidateQueries({ queryKey: ["inventory-products"] }),
      client.invalidateQueries({ queryKey: ["inventory-summary"] }),
      client.invalidateQueries({ queryKey: ["inventory-low-stock"] }),
    ]);
  };

  return (
    <section>
      <div className="page-toolbar">
        <div>
          <span className="eyebrow">Catalog control</span>
          <h2>Products & inventory</h2>
          <p>Update pricing, stock, images and customer visibility.</p>
        </div>
        <button className="button button--primary" type="button" onClick={() => setEditing(null)}>
          <Plus /> Add product
        </button>
      </div>
      <div className="filter-bar">
        <form className="search-box" role="search" onSubmit={submitSearch}>
          <Search />
          <input
            aria-label="Search products"
            placeholder="Search products…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button className="button button--secondary" type="submit">
            Search
          </button>
        </form>
        <label className="select-filter">
          <span className="visually-hidden">Filter by category</span>
          <select
            value={categoryId ?? ""}
            onChange={(event) => setFilters({ category: Number(event.target.value), page: 0 })}
          >
            <option value="">All categories</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="select-filter">
          <span className="visually-hidden">Sort products</span>
          <select
            value={sort}
            onChange={(event) =>
              setFilters({ sort: event.target.value === "newest" ? "newest" : "name", page: 0 })
            }
          >
            <option value="name">Sort: A to Z</option>
            <option value="newest">Sort: Newest added</option>
          </select>
        </label>
      </div>
      {notice && (
        <div className="notice notice--success" role="status">
          {notice}
        </div>
      )}
      {hide.error && (
        <div className="notice notice--error" role="alert">
          {hide.error.message}
        </div>
      )}
      {products.isPending || categories.isPending ? (
        <LoadingState label="Loading inventory…" />
      ) : products.isError || categories.isError ? (
        <ErrorState
          message={(products.error ?? categories.error)?.message ?? "Unable to load inventory."}
          retry={() => {
            void products.refetch();
            void categories.refetch();
          }}
        />
      ) : !products.data.content.length ? (
        <EmptyState title="No products found" message="Change the filters or add a product." />
      ) : (
        <>
          <div className="product-admin-grid">
            {products.data.content.map((product) => (
              <article className="product-admin-card" key={product.id}>
                <div className="product-admin-image">
                  {product.imageUrl ? (
                    <img src={resolveMediaUrl(product.imageUrl)} alt={product.name} />
                  ) : (
                    <ImageOff />
                  )}
                  {product.stock === 0 && <span>Out of stock</span>}
                </div>
                <div className="product-admin-info">
                  <small>{product.categoryName ?? "Uncategorized"}</small>
                  <h3>{product.name}</h3>
                  <p>{product.description || "No description"}</p>
                  <div>
                    <strong>{formatMoney(product.price)}</strong>
                    <span className={product.stock <= 5 ? "stock stock--low" : "stock"}>
                      {product.stock} in stock
                    </span>
                  </div>
                </div>
                <div className="product-admin-actions">
                  <button
                    className="button button--secondary button--small"
                    type="button"
                    onClick={() => setEditing(product)}
                  >
                    <Edit3 /> Edit
                  </button>
                  <button
                    className="button button--danger-ghost button--small"
                    type="button"
                    disabled={hide.isPending}
                    onClick={() => {
                      if (window.confirm(`Hide ${product.name} from customers?`)) hide.mutate(product.id);
                    }}
                  >
                    <Trash2 /> Hide
                  </button>
                </div>
              </article>
            ))}
          </div>
          {products.data.totalPages > 1 && (
            <nav className="pagination" aria-label="Product pages">
              <button
                className="button button--secondary"
                disabled={products.data.first}
                onClick={() => setFilters({ page: page - 1 })}
              >
                Previous
              </button>
              <span>
                Page {page + 1} of {products.data.totalPages}
              </span>
              <button
                className="button button--secondary"
                disabled={products.data.last}
                onClick={() => setFilters({ page: page + 1 })}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
      {editing !== undefined && categories.data && (
        <Modal
          title={editing ? `Edit ${editing.name}` : "Add product"}
          onClose={() => setEditing(undefined)}
          wide
        >
          <ProductEditor
            key={editing?.id ?? "new"}
            product={editing}
            categories={categories.data}
            onClose={() => setEditing(undefined)}
            onSaved={saved}
          />
        </Modal>
      )}
    </section>
  );
}
