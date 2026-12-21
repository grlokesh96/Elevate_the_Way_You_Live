"use client";

import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { ProjectCard } from "@/components/projects/project-card";
import { Input, Select } from "@/components/ui/form-controls";
import { PROPERTY_CATEGORIES, PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import type { Project } from "@/types";

export function ProjectsIndexClient({
  projects,
}: {
  projects: Project[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (category !== "all" && project.category !== category) return false;
      if (!search) return true;
      return `${project.name} ${project.location.locality} ${project.summary}`
        .toLowerCase()
        .includes(search);
    });
  }, [category, projects, query]);

  return (
    <>
      <div className="mt-12 grid gap-4 border border-midnight/15 bg-white p-5 sm:grid-cols-[1.5fr_1fr] sm:p-7">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by project or locality"
            aria-label="Search projects"
            className="pl-11"
          />
        </div>
        <Select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-label="Filter projects by property type"
        >
          <option value="all">All property types</option>
          {PROPERTY_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {PROPERTY_CATEGORY_LABELS[item]}
            </option>
          ))}
        </Select>
      </div>

      <p aria-live="polite" className="mt-8 font-display text-3xl text-midnight">
        {filtered.length} {filtered.length === 1 ? "development" : "developments"}
      </p>

      {filtered.length > 0 ? (
        <motion.div layout className="mt-7 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((project, index) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
              >
                <ProjectCard project={project} index={index} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div role="status" className="mt-7 border border-dashed border-midnight/25 bg-white px-6 py-16 text-center">
          <p className="font-display text-3xl text-midnight">
            No developments found
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-charcoal/65">
            No fictional project matches this search and property type. Try a
            different locality or clear the filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="mt-7 inline-flex h-12 items-center bg-midnight px-7 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-champagne hover:text-midnight"
          >
            Show all developments
          </button>
        </div>
      )}
    </>
  );
}

export default ProjectsIndexClient;