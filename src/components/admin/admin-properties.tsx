"use client";

import { useMemo, useState } from "react";
import { Edit3, Image as ImageIcon, Trash2 } from "lucide-react";

import {
  AddButton,
  AdminDialog,
  AdminEmpty,
  AdminPageHeader,
  AdminPagination,
  AdminSearch,
  ConfirmDialog,
} from "@/components/admin/admin-primitives";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { PROPERTY_CATEGORIES, PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { getAdminGateway } from "@/services/admin";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { formatAreaSqft, formatInr, cn } from "@/lib/utils";
import type { Listing, PropertyCategory, ProjectStatus } from "@/types";
import type { FloorPlanLayoutId } from "@/types/floor-plan";
import { demoFloorPlanLayouts } from "@/data/floor-plans";

const PAGE_SIZE = 6;

interface PropertyFormState {
  id?: string;
  title: string;
  slug: string;
  category: PropertyCategory;
  status: Listing["status"];
  priceInr: string;
  areaSqft: string;
  bedrooms: string;
  bathrooms: string;
  locality: string;
  postalCode: string;
  summary: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  projectId: string;
  featured: boolean;
  constructionStatus: ProjectStatus;
  possessionLabel: string;
}

function toForm(listing: Listing): PropertyFormState {
  return {
    id: listing.id,
    title: listing.title,
    slug: listing.slug,
    category: listing.category,
    status: listing.status,
    priceInr: String(listing.priceInr),
    areaSqft: String(listing.areaSqft),
    bedrooms: listing.bedrooms === null ? "" : String(listing.bedrooms),
    bathrooms: listing.bathrooms === null ? "" : String(listing.bathrooms),
    locality: listing.location.locality,
    postalCode: listing.location.postalCode ?? "",
    summary: listing.summary,
    description: listing.description,
    imageSrc: listing.image.src,
    imageAlt: listing.image.alt,
    projectId: listing.projectId ?? "",
    featured: listing.featured,
    constructionStatus: listing.constructionStatus,
    possessionLabel: listing.possessionLabel,
  };
}

function emptyForm(): PropertyFormState {
  return {
    title: "",
    slug: "",
    category: "luxury-apartment",
    status: "available",
    priceInr: "",
    areaSqft: "",
    bedrooms: "3",
    bathrooms: "2",
    locality: "Gachibowli",
    postalCode: "500032",
    summary: "",
    description: "",
    imageSrc: "/images/hero-elevora.jpg",
    imageAlt: "Fictional Elevora property",
    projectId: "",
    featured: false,
    constructionStatus: "ready-to-move",
    possessionLabel: "Ready to move",
  };
}

export function AdminProperties() {
  const properties = useAdminDataStore((state) => state.properties);
  const images = useAdminDataStore((state) => state.images);
  const models = useAdminDataStore((state) => state.models);
  const floorPlans = useAdminDataStore((state) => state.floorPlans);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<PropertyFormState | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [imageId, setImageId] = useState<string | null>(null);
  const [newImage, setNewImage] = useState({ src: "", alt: "" });
  const [message, setMessage] = useState("");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return properties;
    return properties.filter((property) =>
      `${property.title} ${property.location.locality} ${property.id} ${property.slug}`
        .toLowerCase()
        .includes(search),
    );
  }, [properties, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const imageProperty = properties.find((property) => property.id === imageId);

  const saveProperty = async () => {
    if (!editing) return;
    await getAdminGateway().saveProperty({
      id: editing.id,
      slug: editing.slug,
      title: editing.title,
      category: editing.category,
      status: editing.status,
      priceInr: Number(editing.priceInr),
      areaSqft: Number(editing.areaSqft),
      bedrooms: editing.bedrooms === "" ? null : Number(editing.bedrooms),
      bathrooms: editing.bathrooms === "" ? null : Number(editing.bathrooms),
      locality: editing.locality,
      postalCode: editing.postalCode,
      summary: editing.summary,
      description: editing.description,
      imageSrc: editing.imageSrc,
      imageAlt: editing.imageAlt,
      projectId: editing.projectId || null,
      featured: editing.featured,
      constructionStatus: editing.constructionStatus,
      possessionLabel: editing.possessionLabel,
    });
    setMessage(
      editing.id
        ? `Updated ${editing.title}. Public views now use the new values.`
        : `Added ${editing.title} to the demonstration catalogue.`,
    );
    setEditing(null);
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Property management"
        title="Catalogue and listings."
        description="Add, edit and delete fictional properties, manage images, 3D models and floor plans. Changes reflect across public catalogue views in this browser."
        action={<AddButton label="Add property" onClick={() => setEditing(emptyForm())} />}
      />

      {message ? (
        <p role="status" className="border border-champagne/50 bg-champagne/10 px-5 py-4 text-sm text-charcoal">
          {message}
        </p>
      ) : null}

      <div className="border border-midnight/12 bg-white">
        <div className="grid gap-4 border-b border-midnight/10 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
          <AdminSearch
            value={query}
            onChange={(value) => {
              setQuery(value);
              setPage(1);
            }}
            placeholder="Search title, locality, ID or slug"
            label="Search properties"
          />
          <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
            {filtered.length} properties
          </p>
        </div>

        {pageItems.length === 0 ? (
          <AdminEmpty
            title="No properties found"
            description="Try a different search or add a new demonstration property."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-midnight/10 bg-[#f8f5ef]">
                  {[
                    "Property",
                    "Type",
                    "Price",
                    "Area",
                    "Status",
                    "Public state",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 font-sans text-[9px] uppercase tracking-[0.2em] text-stone"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((property) => (
                  <tr
                    key={property.id}
                    className="border-b border-midnight/10 align-top"
                  >
                    <td className="px-5 py-4">
                      <p className="font-display text-xl text-midnight">
                        {property.title}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-stone">
                        {property.id}
                      </p>
                      <p className="mt-1 text-xs text-charcoal/60">
                        {property.location.locality}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {PROPERTY_CATEGORY_LABELS[property.category]}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {formatInr(property.priceInr)}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {formatAreaSqft(property.areaSqft)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="border border-midnight/15 px-2 py-1 text-[9px] uppercase tracking-[0.16em] text-charcoal/70">
                        {property.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5 text-[10px]">
                        <span className="text-charcoal/70">
                          {images[property.id]?.length ?? 0} images
                        </span>
                        <span className="text-charcoal/70">
                          {models.find(
                            (model) => model.propertyId === property.id,
                          )?.format ?? "procedural"}{" "}
                          · 3D
                        </span>
                        <span className="text-charcoal/70">
                          {floorPlans.find(
                            (plan) => plan.propertyId === property.id,
                          )?.layoutId ?? "3bhk-signature"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(toForm(property))}
                          className="inline-flex h-9 items-center gap-1.5 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight hover:border-champagne"
                        >
                          <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageId(property.id)}
                          className="inline-flex h-9 items-center gap-1.5 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight hover:border-champagne"
                        >
                          <ImageIcon aria-hidden="true" className="h-3.5 w-3.5" />
                          Media
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(property.id)}
                          className="inline-flex h-9 items-center gap-1.5 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-[#9b4d45] hover:border-[#9b4d45]"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          onChange={setPage}
        />
      </div>

      <AdminDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title={editing?.id ? "Edit property" : "Add property"}
        description="All fields are demonstration data. Public catalogue views update immediately after saving."
      >
        {editing ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="admin-property-title">Title</Label>
              <Input
                id="admin-property-title"
                className="mt-2"
                value={editing.title}
                onChange={(event) =>
                  setEditing({ ...editing, title: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-slug">Slug</Label>
              <Input
                id="admin-property-slug"
                className="mt-2"
                value={editing.slug}
                onChange={(event) =>
                  setEditing({ ...editing, slug: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-category">Property type</Label>
              <Select
                id="admin-property-category"
                className="mt-2"
                value={editing.category}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    category: event.target.value as PropertyCategory,
                  })
                }
              >
                {PROPERTY_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {PROPERTY_CATEGORY_LABELS[category]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="admin-property-status">Listing status</Label>
              <Select
                id="admin-property-status"
                className="mt-2"
                value={editing.status}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    status: event.target.value as Listing["status"],
                  })
                }
              >
                <option value="available">Available</option>
                <option value="under-offer">Under offer</option>
                <option value="sold">Sold</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="admin-property-price">Price (INR)</Label>
              <Input
                id="admin-property-price"
                type="number"
                min={0}
                className="mt-2"
                value={editing.priceInr}
                onChange={(event) =>
                  setEditing({ ...editing, priceInr: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-area">Built-up area (sq. ft.)</Label>
              <Input
                id="admin-property-area"
                type="number"
                min={0}
                className="mt-2"
                value={editing.areaSqft}
                onChange={(event) =>
                  setEditing({ ...editing, areaSqft: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-bedrooms">Bedrooms</Label>
              <Input
                id="admin-property-bedrooms"
                type="number"
                min={0}
                className="mt-2"
                value={editing.bedrooms}
                onChange={(event) =>
                  setEditing({ ...editing, bedrooms: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-bathrooms">Bathrooms</Label>
              <Input
                id="admin-property-bathrooms"
                type="number"
                min={0}
                className="mt-2"
                value={editing.bathrooms}
                onChange={(event) =>
                  setEditing({ ...editing, bathrooms: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-locality">Locality</Label>
              <Input
                id="admin-property-locality"
                className="mt-2"
                value={editing.locality}
                onChange={(event) =>
                  setEditing({ ...editing, locality: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-postal">Postal code</Label>
              <Input
                id="admin-property-postal"
                className="mt-2"
                value={editing.postalCode}
                onChange={(event) =>
                  setEditing({ ...editing, postalCode: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-construction">
                Construction status
              </Label>
              <Select
                id="admin-property-construction"
                className="mt-2"
                value={editing.constructionStatus}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    constructionStatus: event.target.value as ProjectStatus,
                  })
                }
              >
                {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="admin-property-possession">Possession label</Label>
              <Input
                id="admin-property-possession"
                className="mt-2"
                value={editing.possessionLabel}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    possessionLabel: event.target.value,
                  })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="admin-property-summary">Summary</Label>
              <Textarea
                id="admin-property-summary"
                className="mt-2 min-h-24"
                value={editing.summary}
                onChange={(event) =>
                  setEditing({ ...editing, summary: event.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="admin-property-description">Description</Label>
              <Textarea
                id="admin-property-description"
                className="mt-2"
                value={editing.description}
                onChange={(event) =>
                  setEditing({ ...editing, description: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-image">Image path</Label>
              <Input
                id="admin-property-image"
                className="mt-2"
                value={editing.imageSrc}
                onChange={(event) =>
                  setEditing({ ...editing, imageSrc: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="admin-property-image-alt">Image alt</Label>
              <Input
                id="admin-property-image-alt"
                className="mt-2"
                value={editing.imageAlt}
                onChange={(event) =>
                  setEditing({ ...editing, imageAlt: event.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-3 text-sm text-charcoal/75">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      featured: event.target.checked,
                    })
                  }
                  className="h-5 w-5 accent-[#c8a96b]"
                />
                Feature this property on the homepage
              </label>
            </div>
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row">
              <Button
                type="button"
                variant="dark"
                onClick={() => void saveProperty()}
              >
                Save property
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </AdminDialog>

      <AdminDialog
        open={imageProperty !== null}
        onOpenChange={(open) => {
          if (!open) setImageId(null);
        }}
        title="Media, 3D and floor plan"
        description="Manage the images, model and interactive plan associated with this property."
      >
        {imageProperty ? (
          <div className="space-y-8">
            <div>
              <h3 className="font-display text-2xl text-midnight">
                Property images
              </h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {(images[imageProperty.id] ?? []).map((image, index) => (
                  <li
                    key={`${image.src}-${index}`}
                    className="flex items-center justify-between gap-3 border border-midnight/12 p-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs text-midnight">
                        {image.src}
                      </span>
                      <span className="mt-1 block truncate text-[10px] text-stone">
                        {image.alt}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (
                          images[imageProperty.id] ?? []
                        ).filter((_, imageIndex) => imageIndex !== index);
                        useAdminDataStore
                          .getState()
                          .setPropertyImages(imageProperty.id, next);
                      }}
                      className="shrink-0 text-xs text-[#9b4d45] underline underline-offset-4"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="/images/example.jpg"
                  value={newImage.src}
                  onChange={(event) =>
                    setNewImage({ ...newImage, src: event.target.value })
                  }
                />
                <Input
                  placeholder="Image alt text"
                  value={newImage.alt}
                  onChange={(event) =>
                    setNewImage({ ...newImage, alt: event.target.value })
                  }
                />
              </div>
              <Button
                type="button"
                variant="dark"
                size="sm"
                className="mt-3"
                onClick={() => {
                  if (!newImage.src.trim()) return;
                  const next = [
                    ...(images[imageProperty.id] ?? []),
                    { src: newImage.src.trim(), alt: newImage.alt.trim() || "Fictional property image" },
                  ];
                  useAdminDataStore
                    .getState()
                    .setPropertyImages(imageProperty.id, next);
                  setNewImage({ src: "", alt: "" });
                }}
              >
                Add image
              </Button>
            </div>

            <div className="border-t border-midnight/12 pt-6">
              <h3 className="font-display text-2xl text-midnight">
                3D model management
              </h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <select
                  value={
                    models.find(
                      (model) => model.propertyId === imageProperty.id,
                    )?.format ?? "procedural"
                  }
                  onChange={(event) =>
                    useAdminDataStore.getState().setPropertyModel(
                      imageProperty.id,
                      {
                        modelUrl:
                          models.find(
                            (model) => model.propertyId === imageProperty.id,
                          )?.modelUrl ?? "",
                        format: event.target.value as
                          | "glb"
                          | "gltf"
                          | "procedural",
                        status: "active",
                      },
                    )
                  }
                  className="h-11 border border-midnight/20 bg-white px-3 text-sm"
                >
                  <option value="procedural">Procedural model</option>
                  <option value="glb">GLB model</option>
                  <option value="gltf">glTF model</option>
                </select>
                <Input
                  className="sm:col-span-2"
                  placeholder="/models/property.glb (local asset path)"
                  value={
                    models.find(
                      (model) => model.propertyId === imageProperty.id,
                    )?.modelUrl ?? ""
                  }
                  onChange={(event) =>
                    useAdminDataStore.getState().setPropertyModel(
                      imageProperty.id,
                      {
                        modelUrl: event.target.value,
                        format:
                          models.find(
                            (model) => model.propertyId === imageProperty.id,
                          )?.format ?? "procedural",
                        status: "active",
                      },
                    )
                  }
                />
              </div>
              <p className="mt-3 text-xs leading-6 text-charcoal/55">
                Model paths are stored as local asset references. No external
                model is downloaded or executed.
              </p>
            </div>

            <div className="border-t border-midnight/12 pt-6">
              <h3 className="font-display text-2xl text-midnight">
                Floor plan management
              </h3>
              <select
                className="mt-4 h-11 w-full border border-midnight/20 bg-white px-3 text-sm"
                value={
                  floorPlans.find(
                    (plan) => plan.propertyId === imageProperty.id,
                  )?.layoutId ?? "3bhk-signature"
                }
                onChange={(event) =>
                  useAdminDataStore.getState().setPropertyFloorPlan(
                    imageProperty.id,
                    event.target.value as FloorPlanLayoutId,
                  )
                }
              >
                {demoFloorPlanLayouts.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.configuration} · {plan.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}
      </AdminDialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete property?"
        description="This removes the property from the demonstration catalogue and public views."
        onConfirm={() => {
          if (deleteId) {
            void getAdminGateway().deleteProperty(deleteId);
            setMessage("Property deleted from the demonstration catalogue.");
          }
        }}
      />
    </div>
  );
}

export default AdminProperties;