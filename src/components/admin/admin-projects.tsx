"use client";

import { useMemo, useState } from "react";
import { Edit3, Trash2 } from "lucide-react";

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
import type { Project, PropertyCategory, ProjectStatus } from "@/types";

const PAGE_SIZE = 6;

interface FormState {
  id?: string;
  name: string;
  slug: string;
  category: PropertyCategory;
  status: ProjectStatus;
  locality: string;
  postalCode: string;
  summary: string;
  imageSrc: string;
  imageAlt: string;
}

function toForm(project: Project): FormState {
  return {
    id: project.id,
    name: project.name,
    slug: project.slug,
    category: project.category,
    status: project.status,
    locality: project.location.locality,
    postalCode: project.location.postalCode ?? "",
    summary: project.summary,
    imageSrc: project.image.src,
    imageAlt: project.image.alt,
  };
}

export function AdminProjects() {
  const projects = useAdminDataStore((state) => state.projects);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<FormState | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return projects;
    return projects.filter((project) =>
      `${project.name} ${project.location.locality} ${project.id} ${project.slug}`
        .toLowerCase()
        .includes(search),
    );
  }, [projects, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Project management"
        title="Developments and masterplans."
        description="Add, edit and delete fictional projects. Project links and public pages update in this browser."
        action={
          <AddButton
            label="Add project"
            onClick={() =>
              setEditing({
                name: "",
                slug: "",
                category: "luxury-apartment",
                status: "planned",
                locality: "Kokapet",
                postalCode: "500075",
                summary: "",
                imageSrc: "/images/hero-elevora.jpg",
                imageAlt: "Fictional Elevora project",
              })
            }
          />
        }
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
            placeholder="Search project, locality, ID or slug"
            label="Search projects"
          />
          <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
            {filtered.length} projects
          </p>
        </div>

        {pageItems.length === 0 ? (
          <AdminEmpty
            title="No projects found"
            description="Try another search or add a new project."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-midnight/10 bg-[#f8f5ef]">
                  {["Project", "Type", "Status", "Locality", "ID", "Actions"].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 font-sans text-[9px] uppercase tracking-[0.2em] text-stone"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((project) => (
                  <tr key={project.id} className="border-b border-midnight/10">
                    <td className="px-5 py-4">
                      <p className="font-display text-xl text-midnight">
                        {project.name}
                      </p>
                      <p className="mt-1 text-xs text-charcoal/60">
                        {project.slug}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {PROPERTY_CATEGORY_LABELS[project.category]}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {PROJECT_STATUS_LABELS[project.status]}
                    </td>
                    <td className="px-5 py-4 text-xs text-charcoal/70">
                      {project.location.locality}
                    </td>
                    <td className="px-5 py-4 font-mono text-[10px] text-stone">
                      {project.id}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(toForm(project))}
                          className="inline-flex h-9 items-center gap-1.5 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight hover:border-champagne"
                        >
                          <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(project.id)}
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
        title={editing?.id ? "Edit project" : "Add project"}
        description="Project changes are stored as demonstration data and reflected in public project pages."
      >
        {editing ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="project-name">Name</Label>
              <Input
                id="project-name"
                className="mt-2"
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="project-slug">Slug</Label>
              <Input
                id="project-slug"
                className="mt-2"
                value={editing.slug}
                onChange={(event) =>
                  setEditing({ ...editing, slug: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="project-category">Type</Label>
              <Select
                id="project-category"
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
              <Label htmlFor="project-status">Status</Label>
              <Select
                id="project-status"
                className="mt-2"
                value={editing.status}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    status: event.target.value as ProjectStatus,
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
              <Label htmlFor="project-locality">Locality</Label>
              <Input
                id="project-locality"
                className="mt-2"
                value={editing.locality}
                onChange={(event) =>
                  setEditing({ ...editing, locality: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="project-postal">Postal code</Label>
              <Input
                id="project-postal"
                className="mt-2"
                value={editing.postalCode}
                onChange={(event) =>
                  setEditing({ ...editing, postalCode: event.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="project-summary">Summary</Label>
              <Textarea
                id="project-summary"
                className="mt-2"
                value={editing.summary}
                onChange={(event) =>
                  setEditing({ ...editing, summary: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="project-image">Image path</Label>
              <Input
                id="project-image"
                className="mt-2"
                value={editing.imageSrc}
                onChange={(event) =>
                  setEditing({ ...editing, imageSrc: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="project-image-alt">Image alt</Label>
              <Input
                id="project-image-alt"
                className="mt-2"
                value={editing.imageAlt}
                onChange={(event) =>
                  setEditing({ ...editing, imageAlt: event.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row">
              <Button
                type="button"
                variant="dark"
                onClick={() => {
                  if (!editing) return;
                  void getAdminGateway().saveProject({
                    id: editing.id,
                    slug: editing.slug,
                    name: editing.name,
                    category: editing.category,
                    status: editing.status,
                    locality: editing.locality,
                    postalCode: editing.postalCode,
                    summary: editing.summary,
                    imageSrc: editing.imageSrc,
                    imageAlt: editing.imageAlt,
                  });
                  setMessage(`Saved ${editing.name}.`);
                  setEditing(null);
                }}
              >
                Save project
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

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete project?"
        description="This removes the project from demonstration data and public project pages."
        onConfirm={() => {
          if (deleteId) {
            void getAdminGateway().deleteProject(deleteId);
            setMessage("Project deleted.");
          }
        }}
      />
    </div>
  );
}

export default AdminProjects;