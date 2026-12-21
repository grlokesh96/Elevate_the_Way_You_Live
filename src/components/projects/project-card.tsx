import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Box, MapPin } from "lucide-react";

import { PROJECT_STATUS_LABELS } from "@/constants/property";
import { PROPERTY_CATEGORY_LABELS } from "@/constants/site";
import { INVENTORY_PROJECT_ID } from "@/data/inventory";
import type { Project } from "@/types";

export function ProjectCard({
  project,
  index,
}: {
  project: Project;
  index: number;
}) {
  const isInventoryProject = project.id === INVENTORY_PROJECT_ID;

  return (
    <article className="group flex h-full flex-col border border-midnight/12 bg-white">
      <Link
        href={`/projects/${project.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-charcoal"
        aria-label={`View ${project.name} project details`}
      >
        <Image
          src={project.image.src}
          alt={project.image.alt}
          fill
          sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-midnight/75 via-transparent to-transparent"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
          <span className="bg-midnight/85 px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne">
            {String(index + 1).padStart(2, "0")}
          </span>
          {isInventoryProject ? (
            <span className="bg-champagne px-3 py-2 font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-midnight">
              240-home 3D inventory
            </span>
          ) : null}
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 text-ivory">
          <p className="font-sans text-[9px] uppercase tracking-[0.24em] text-champagne">
            {PROJECT_STATUS_LABELS[project.status]}
          </p>
          <h2 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            {project.name}
          </h2>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
          <span>{PROPERTY_CATEGORY_LABELS[project.category]}</span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-champagne" />
            {project.location.locality}
          </span>
        </div>
        <p className="mt-4 text-sm leading-7 text-charcoal/65">
          {project.summary}
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-7 sm:flex-row">
          <Link
            href={`/projects/${project.slug}`}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 bg-midnight px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-champagne hover:text-midnight"
          >
            View project
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          {isInventoryProject ? (
            <Link
              href="/explore-3d?tower=A&floor=12&unit=A-12-03"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:border-champagne"
            >
              <Box aria-hidden="true" className="h-4 w-4" />
              Explore in 3D
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default ProjectCard;