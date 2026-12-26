import type { Level } from "@/lib/render-quality";

/**
 * Keys that force drei's `Environment` and `ContactShadows` to remount when the
 * day/night rig or the quality preset changes.
 *
 * They must be unique among siblings: both used to be `String(night) + level`,
 * which made React warn about two children called `falseMedium` and left the
 * scene up to reconciliation behaviour that React does not support.
 */
export function sceneRigKeys(night: boolean, level: Level) {
  const rig = `${night ? "night" : "day"}-${level}`;
  return {
    environment: `${rig}-environment`,
    contactShadows: `${rig}-contact-shadows`,
  };
}
