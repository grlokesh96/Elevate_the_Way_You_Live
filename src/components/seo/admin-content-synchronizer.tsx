"use client";

import { useEffect } from "react";

import { useAdminDataStore } from "@/store/use-admin-data-store";

/**
 * Keeps admin-managed homepage content synchronized in the browser.
 * The tagline remains fixed to the exact Elevora brand line.
 */
export function AdminContentSynchronizer() {
  const content = useAdminDataStore((state) => state.content);

  useEffect(() => {
    const announcement = document.getElementById("elevora-announcement");
    if (announcement) announcement.textContent = content.announcement;
    const subtitle = document.getElementById("elevora-hero-subtitle");
    if (subtitle) subtitle.textContent = content.heroSubtitle;
    const contactNote = document.getElementById("elevora-contact-note");
    if (contactNote) contactNote.textContent = content.contactNote;
  }, [content]);

  return null;
}

export default AdminContentSynchronizer;