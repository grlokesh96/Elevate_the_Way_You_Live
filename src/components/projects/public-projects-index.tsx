"use client";

import { useAdminDataStore } from "@/store/use-admin-data-store";
import { ProjectsIndexClient } from "@/components/projects/projects-index-client";

export function PublicProjectsIndex() {
  const projects = useAdminDataStore((state) => state.projects);
  return <ProjectsIndexClient projects={projects} />;
}

export default PublicProjectsIndex;
