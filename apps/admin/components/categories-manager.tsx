"use client";

import * as React from "react";
import { Download, Edit3, Plus, Trash2 } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Select } from "@aquacare/ui/components/ui/select";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { ImageUploader } from "@/components/image-uploader";
import { downloadCsvFile, toCsv } from "@/lib/csv";

type AttrItem = {
  id?: string;
  name: string;
  key: string;
  inputType: "SELECT" | "MULTISELECT" | "BOOLEAN" | "TEXT" | "NUMBER";
  options: string[];
  isFilterable: boolean;
  displayOrder: number;
};

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  parent: { id: string; name: string } | null;
  attributes: Array<{
    id: string;
    name: string;
    key: string;
    inputType: "SELECT" | "MULTISELECT" | "BOOLEAN" | "TEXT" | "NUMBER";
    options: unknown;
    isFilterable: boolean;
    displayOrder: number;
  }>;
  _count: { products: number; children: number };
};

export function CategoriesManager({ initialCategories }: { initialCategories: CategoryItem[] }) {
  const [categories, setCategories] = React.useState(initialCategories);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [parentId, setParentId] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [displayOrder, setDisplayOrder] = React.useState("0");
  const [attributes, setAttributes] = React.useState<AttrItem[]>([]);

  function openNew() {
    setEditingId(null);
    setName("");
    setSlug("");
    setParentId("");
    setImageUrl("");
    setDisplayOrder(String(categories.length + 1));
    setAttributes([
      {
        name: "Purification Technology",
        key: "technology",
        inputType: "SELECT",
        options: ["RO + UV + UF", "Alkaline / Copper RO", "UV + UF"],
        isFilterable: true,
        displayOrder: 0,
      },
    ]);
    setFormOpen(true);
  }

  function openEdit(c: CategoryItem) {
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.slug);
    setParentId(c.parentId || "");
    setImageUrl(c.imageUrl || "");
    setDisplayOrder(String(c.displayOrder));
    setAttributes(
      c.attributes.map((a) => ({
        id: a.id,
        name: a.name,
        key: a.key,
        inputType: a.inputType,
        options: Array.isArray(a.options) ? (a.options as string[]) : [],
        isFilterable: a.isFilterable,
        displayOrder: a.displayOrder,
      }))
    );
    setFormOpen(true);
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(editingId ? `/api/categories/${editingId}` : "/api/categories", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          parentId: parentId || null,
          imageUrl: imageUrl || null,
          displayOrder: Number(displayOrder) || 0,
          attributes,
        }),
      });
      if (res.ok) {
        setFormOpen(false);
        const listRes = await fetch("/api/categories");
        const listData = await listRes.json();
        if (listData.categories) setCategories(listData.categories);
      } else {
        const d = await res.json();
        alert(d.error || "Failed to save category");
      }
    } finally {
      setSaving(false);
    }
  }

  async function removeCategory(c: CategoryItem) {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    const res = await fetch(`/api/categories/${c.id}`, { method: "DELETE" });
    if (res.ok) {
      setCategories((prev) => prev.filter((item) => item.id !== c.id));
    } else {
      const d = await res.json();
      alert(d.error || "Cannot delete category");
    }
  }

  function exportCsv() {
    const csv = toCsv(
      ["Name", "Slug", "Parent", "Attributes", "Products", "Order"],
      categories.map((c) => [
        c.name,
        c.slug,
        c.parent?.name || "",
        c.attributes.map((a) => a.name).join(" | "),
        c._count.products,
        c.displayOrder,
      ])
    );
    downloadCsvFile("aquacare-categories.csv", csv);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories & Public Filters</h1>
          <p className="text-sm text-muted-foreground">
            Define nested categories and filterable specifications (technology, capacity, installation, warranty).
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv} className="gap-1.5">
            <Download className="size-4" />
            Export CSV
          </Button>
          <Button onClick={openNew} className="gap-1.5">
            <Plus className="size-4" />
            Add Category
          </Button>
        </div>
      </div>

      {formOpen && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Category & Filter Attributes" : "New Category"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveCategory} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Category Name</Label>
                  <Input
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editingId) {
                        setSlug(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/(^-|-$)/g, "")
                        );
                      }
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Slug</Label>
                  <Input required value={slug} onChange={(e) => setSlug(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Parent Category</Label>
                  <Select value={parentId} onChange={(e) => setParentId(e.target.value)}>
                    <option value="">None (Top-level)</option>
                    {categories
                      .filter((c) => c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </Select>
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>Category Tile Image</Label>
                  <ImageUploader value={imageUrl} onChange={setImageUrl} folder="categories" />
                </div>
                <div className="space-y-1.5">
                  <Label>Display Order</Label>
                  <Input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-border p-4 bg-secondary/30">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">Filterable Category Attributes</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setAttributes((prev) => [
                        ...prev,
                        {
                          name: "",
                          key: "",
                          inputType: "SELECT",
                          options: [],
                          isFilterable: true,
                          displayOrder: prev.length,
                        },
                      ])
                    }
                  >
                    + Add Filter Attribute
                  </Button>
                </div>
                {attributes.map((attr, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-4 gap-2 bg-card p-3 rounded-xl border border-border"
                  >
                    <Input
                      placeholder="Label (e.g. Storage Capacity)"
                      value={attr.name}
                      onChange={(e) =>
                        setAttributes((prev) =>
                          prev.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a))
                        )
                      }
                    />
                    <Input
                      placeholder="Key (e.g. capacity)"
                      value={attr.key}
                      onChange={(e) =>
                        setAttributes((prev) =>
                          prev.map((a, i) => (i === idx ? { ...a, key: e.target.value } : a))
                        )
                      }
                    />
                    <Input
                      placeholder="Comma options (6L, 8L, 10L)"
                      value={attr.options.join(", ")}
                      onChange={(e) =>
                        setAttributes((prev) =>
                          prev.map((a, i) =>
                            i === idx
                              ? {
                                  ...a,
                                  options: e.target.value
                                    .split(",")
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : a
                          )
                        )
                      }
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={attr.isFilterable}
                          onChange={(e) =>
                            setAttributes((prev) =>
                              prev.map((a, i) =>
                                i === idx ? { ...a, isFilterable: e.target.checked } : a
                              )
                            )
                          }
                        />
                        Filterable
                      </label>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() =>
                          setAttributes((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Category"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="py-3 px-2">Category</th>
                <th className="py-3 px-2">Parent</th>
                <th className="py-3 px-2">Filter Attributes</th>
                <th className="py-3 px-2">Products</th>
                <th className="py-3 px-2">Order</th>
                <th className="py-3 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-secondary/30">
                  <td className="py-3 px-2 font-semibold">
                    <div className="flex items-center gap-2.5">
                      {c.imageUrl && (
                        <div className="h-9 w-[82px] rounded-lg overflow-hidden shrink-0">
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div>
                        <p>{c.name}</p>
                        <p className="text-xs font-mono text-muted-foreground">{c.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">
                    {c.parent?.name || "—"}
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex flex-wrap gap-1">
                      {c.attributes.map((a) => (
                        <Badge key={a.id} variant="aqua">
                          {a.name}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <Badge variant="secondary">{c._count.products}</Badge>
                  </td>
                  <td className="py-3 px-2">{c.displayOrder}</td>
                  <td className="py-3 px-2 text-right">
                    <div className="inline-flex gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(c)}>
                        <Edit3 className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => removeCategory(c)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
