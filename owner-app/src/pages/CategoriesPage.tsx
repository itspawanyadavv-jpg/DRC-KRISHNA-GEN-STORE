import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Layers3, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { createCategory, deleteCategory, getCategories, updateCategory } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import { Modal } from "../components/Modal";
import type { Category } from "../types";

const schema = z.object({ name: z.string().trim().min(2, "Enter a category name.") });
type FormValues = z.infer<typeof schema>;

export function CategoriesPage() {
  const client = useQueryClient();
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const [editing, setEditing] = useState<Category | null | undefined>();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const remove = useMutation({ mutationFn: deleteCategory, onSuccess: () => client.invalidateQueries({ queryKey: ["categories"] }) });

  const open = (category: Category | null) => { setEditing(category); reset({ name: category?.name ?? "" }); };
  const close = () => setEditing(undefined);
  const submit = handleSubmit(async ({ name }) => {
    try {
      if (editing) await updateCategory(editing.id, name.trim()); else await createCategory(name.trim());
      await client.invalidateQueries({ queryKey: ["categories"] });
      close();
    } catch (error) { setError("root", { message: error instanceof Error ? error.message : "Unable to save category." }); }
  });

  return <section><div className="page-toolbar"><div><span className="eyebrow">Catalog structure</span><h2>Product categories</h2><p>Organize the storefront filters customers use while shopping.</p></div><button className="button button--primary" type="button" onClick={() => open(null)}><Plus /> Add category</button></div>{remove.error && <div className="notice notice--error" role="alert">{remove.error.message}</div>}{categories.isPending ? <LoadingState /> : categories.isError ? <ErrorState message={categories.error.message} retry={() => void categories.refetch()} /> : !categories.data.length ? <EmptyState title="No categories" message="Create the first category for your product catalog." /> : <div className="category-admin-grid">{categories.data.map((category) => <article className="category-admin-card" key={category.id}><span><Layers3 /></span><div><small>Category #{category.id}</small><h3>{category.name}</h3></div><div className="row-actions"><button className="icon-button" type="button" aria-label={`Edit ${category.name}`} onClick={() => open(category)}><Edit3 /></button><button className="icon-button icon-button--danger" type="button" aria-label={`Delete ${category.name}`} onClick={() => { if (window.confirm(`Delete ${category.name}? Products must be moved first.`)) remove.mutate(category.id); }}><Trash2 /></button></div></article>)}</div>}{editing !== undefined && <Modal title={editing ? "Edit category" : "Add category"} onClose={close}><form className="form-stack" onSubmit={submit} noValidate>{errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}<label>Category name<input autoFocus {...register("name")} />{errors.name && <span className="field-error">{errors.name.message}</span>}</label><div className="modal-actions"><button className="button button--secondary" type="button" onClick={close}>Cancel</button><button className="button button--primary" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save category"}</button></div></form></Modal>}</section>;
}
