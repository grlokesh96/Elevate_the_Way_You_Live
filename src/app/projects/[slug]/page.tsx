import type { Metadata } from "next";

import { demoProjects, getProjectBySlug } from "@/data";
import ProjectDetailClient from "./project-detail-client";

export function generateStaticParams() {
  return demoProjects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return { title: "Project" };
  }

  return {
    title: project.name,
    description: `${project.summary} Fictional demonstration project in ${project.location.locality}, Hyderabad.`,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      title: `${project.name} · Elevora`,
      description: project.summary,
      images: [
        {
          url: project.image.src,
          alt: project.image.alt,
        },
      ],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProjectDetailClient slug={slug} />;
}
