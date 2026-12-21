"use client";

import { useState } from "react";
import { Edit3, Trash2 } from "lucide-react";

import {
  AddButton,
  AdminDialog,
  AdminPageHeader,
  ConfirmDialog,
} from "@/components/admin/admin-primitives";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/form-controls";
import { Label } from "@/components/ui/form-primitives";
import { Checkbox } from "@/components/ui/form-primitives";
import { AMENITY_IDS, AMENITY_LABELS } from "@/constants/amenities";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import type { AdminTestimonial } from "@/types/admin";
import type { AmenityId } from "@/types";

export function AdminContent() {
  const content = useAdminDataStore((state) => state.content);
  const updateContent = useAdminDataStore((state) => state.updateContent);
  const amenities = useAdminDataStore((state) => state.amenities);
  const setAmenities = useAdminDataStore((state) => state.setAmenities);
  const testimonials = useAdminDataStore((state) => state.testimonials);
  const upsertTestimonial = useAdminDataStore(
    (state) => state.upsertTestimonial,
  );
  const deleteTestimonial = useAdminDataStore(
    (state) => state.deleteTestimonial,
  );

  const [editing, setEditing] = useState<AdminTestimonial | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Content and amenities"
        title="The words and details of Elevora."
        description="Edit demonstration content, manage amenities, and publish or hide fictional testimonials."
      />

      {message ? (
        <p role="status" className="border border-champagne/50 bg-champagne/10 px-5 py-4 text-sm text-charcoal">
          {message}
        </p>
      ) : null}

      <section className="border border-midnight/12 bg-white p-6 sm:p-8">
        <h2 className="font-display text-3xl text-midnight">
          Homepage and contact content
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="content-announcement">Announcement</Label>
            <Input
              id="content-announcement"
              className="mt-2"
              value={content.announcement}
              onChange={(event) =>
                updateContent({ announcement: event.target.value })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="content-hero-subtitle">Hero supporting text</Label>
            <Textarea
              id="content-hero-subtitle"
              className="mt-2"
              value={content.heroSubtitle}
              onChange={(event) =>
                updateContent({ heroSubtitle: event.target.value })
              }
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="content-contact-note">Contact note</Label>
            <Textarea
              id="content-contact-note"
              className="mt-2"
              value={content.contactNote}
              onChange={(event) =>
                updateContent({ contactNote: event.target.value })
              }
            />
          </div>
        </div>
        <Button
          type="button"
          variant="dark"
          className="mt-6"
          onClick={() =>
            setMessage("Content saved. Public pages use these demonstration values.")
          }
        >
          Save content
        </Button>
      </section>

      <section className="border border-midnight/12 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl text-midnight">
              Amenities management
            </h2>
            <p className="mt-2 text-sm text-charcoal/60">
              Toggle the amenities available for demonstration properties.
            </p>
          </div>
          <Button
            type="button"
            variant="dark"
            onClick={() =>
              setMessage("Amenity list saved for the demonstration catalogue.")
            }
          >
            Save amenities
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AMENITY_IDS.map((amenity) => (
            <label
              key={amenity}
              className="flex cursor-pointer items-center gap-3 border border-midnight/12 p-4 text-sm text-charcoal/75"
            >
              <Checkbox
                checked={amenities.includes(amenity)}
                onCheckedChange={(checked) =>
                  setAmenities(
                    checked === true
                      ? [...amenities, amenity]
                      : amenities.filter((item) => item !== amenity),
                  )
                }
                aria-label={AMENITY_LABELS[amenity]}
              />
              {AMENITY_LABELS[amenity]}
            </label>
          ))}
        </div>
        <p className="mt-4 text-xs text-charcoal/55">
          Amenities are stored as part of the demonstration catalogue. Existing
          property amenity arrays remain unchanged unless edited on a property.
        </p>
      </section>

      <section className="border border-midnight/12 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl text-midnight">
              Testimonials
            </h2>
            <p className="mt-2 text-sm text-charcoal/60">
              All testimonials are fictional and labelled on the public site.
            </p>
          </div>
          <AddButton
            label="Add testimonial"
            onClick={() =>
              setEditing({
                id: `testimonial-${Date.now().toString(36)}`,
                quote: "",
                name: "",
                context: "Fictional demonstration resident",
                isPublished: true,
              })
            }
          />
        </div>

        <ul className="mt-6 space-y-4">
          {testimonials.map((testimonial) => (
            <li
              key={testimonial.id}
              className="flex flex-col gap-4 border-b border-midnight/10 pb-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div>
                <p className="font-display text-2xl text-midnight">
                  “{testimonial.quote}”
                </p>
                <p className="mt-2 text-xs text-charcoal/65">
                  {testimonial.name} · {testimonial.context}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-stone">
                  {testimonial.isPublished ? "Published" : "Hidden"}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(testimonial)}
                  className="inline-flex h-9 items-center gap-1.5 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight hover:border-champagne"
                >
                  <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(testimonial.id)}
                  className="inline-flex h-9 items-center gap-1.5 border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-[#9b4d45] hover:border-[#9b4d45]"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <AdminDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title="Testimonial"
        description="Fictional testimonial displayed with a clear demonstration label."
      >
        {editing ? (
          <div className="space-y-5">
            <div>
              <Label htmlFor="testimonial-quote">Quote</Label>
              <Textarea
                id="testimonial-quote"
                className="mt-2"
                value={editing.quote}
                onChange={(event) =>
                  setEditing({ ...editing, quote: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="testimonial-name">Name</Label>
              <Input
                id="testimonial-name"
                className="mt-2"
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="testimonial-context">Context</Label>
              <Input
                id="testimonial-context"
                className="mt-2"
                value={editing.context}
                onChange={(event) =>
                  setEditing({ ...editing, context: event.target.value })
                }
              />
            </div>
            <label className="flex items-center gap-3 text-sm text-charcoal/75">
              <input
                type="checkbox"
                checked={editing.isPublished}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    isPublished: event.target.checked,
                  })
                }
                className="h-5 w-5 accent-[#c8a96b]"
              />
              Published on the public website
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                variant="dark"
                onClick={() => {
                  upsertTestimonial(editing);
                  setEditing(null);
                  setMessage("Testimonial saved.");
                }}
              >
                Save testimonial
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
        title="Delete testimonial?"
        description="This removes the fictional testimonial from the demonstration website."
        onConfirm={() => {
          if (deleteId) {
            deleteTestimonial(deleteId);
            setMessage("Testimonial deleted.");
          }
        }}
      />

      <p className="text-xs text-charcoal/55">
        Available amenity IDs: {AMENITY_IDS.join(", ")}
      </p>
    </div>
  );
}

export default AdminContent;