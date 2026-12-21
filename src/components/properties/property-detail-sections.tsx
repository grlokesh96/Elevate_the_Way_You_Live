import Image from "next/image";
import { Download, ExternalLink } from "lucide-react";

import { LANDMARK_CATEGORY_LABELS, LANDMARK_COLORS } from "@/constants/landmarks";
import { formatInr } from "@/lib/utils";
import type { ListingDetail } from "@/types";

export function PaymentPlanTable({
  detail,
  priceInr,
}: {
  detail: ListingDetail;
  priceInr: number;
}) {
  const total = detail.paymentPlan.reduce(
    (sum, milestone) => sum + milestone.percentage,
    0,
  );

  return (
    <div className="overflow-x-auto border border-midnight/15 bg-white">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <caption className="sr-only">
          Demonstration payment plan with indicative milestone amounts
        </caption>
        <thead>
          <tr className="border-b border-midnight/15 bg-midnight/[0.025]">
            <th
              scope="col"
              className="px-5 py-4 font-sans text-[10px] uppercase tracking-[0.22em] text-stone"
            >
              Milestone
            </th>
            <th
              scope="col"
              className="px-5 py-4 font-sans text-[10px] uppercase tracking-[0.22em] text-stone"
            >
              Share
            </th>
            <th
              scope="col"
              className="px-5 py-4 font-sans text-[10px] uppercase tracking-[0.22em] text-stone"
            >
              Indicative amount
            </th>
            <th
              scope="col"
              className="px-5 py-4 font-sans text-[10px] uppercase tracking-[0.22em] text-stone"
            >
              Timing
            </th>
          </tr>
        </thead>
        <tbody>
          {detail.paymentPlan.map((milestone) => (
            <tr key={milestone.id} className="border-b border-midnight/10">
              <th scope="row" className="px-5 py-5 font-display text-xl text-midnight">
                {milestone.label}
              </th>
              <td className="px-5 py-5 text-sm text-charcoal/75">
                {milestone.percentage}%
              </td>
              <td className="px-5 py-5 font-sans text-sm text-midnight">
                {formatInr(Math.round((priceInr * milestone.percentage) / 100))}
              </td>
              <td className="px-5 py-5 text-xs leading-6 text-charcoal/60">
                {milestone.note}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th
              scope="row"
              className="px-5 py-5 font-sans text-[10px] uppercase tracking-[0.22em] text-stone"
            >
              Total
            </th>
            <td className="px-5 py-5 text-sm text-charcoal/75">{total}%</td>
            <td className="px-5 py-5 font-sans text-sm text-midnight">
              {formatInr(priceInr)}
            </td>
            <td className="px-5 py-5 text-xs text-charcoal/55">
              Indicative only
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function ConstructionProgress({ detail }: { detail: ListingDetail }) {
  return (
    <div className="border border-midnight/15 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-stone">
            Construction progress
          </p>
          <h3 className="mt-3 font-display text-3xl text-midnight">
            {detail.constructionProgress}% complete
          </h3>
        </div>
        <p className="text-xs text-stone">
          Sample updated {new Date(detail.updatedAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      </div>
      <div
        className="mt-6 h-2 overflow-hidden bg-midnight/10"
        role="progressbar"
        aria-label="Construction progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={detail.constructionProgress}
      >
        <div
          className="h-full bg-champagne"
          style={{ width: `${detail.constructionProgress}%` }}
        />
      </div>
      <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {detail.constructionStages.map((stage) => (
          <li key={stage.id} className="border-t border-midnight/15 pt-4">
            <p className="font-sans text-[9px] uppercase tracking-[0.22em] text-stone">
              {stage.status === "complete"
                ? "Complete"
                : stage.status === "in-progress"
                  ? "In progress"
                  : "Upcoming"}
            </p>
            <p className="mt-2 font-display text-2xl text-midnight">
              {stage.label}
            </p>
            <p className="mt-2 text-xs text-charcoal/65">
              {stage.percentage}% · {stage.date}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-xs leading-6 text-charcoal/55">
        Progress percentages and dates are illustrative demonstration data and
        are not a construction commitment or approval record.
      </p>
    </div>
  );
}

export function SpecificationsList({ detail }: { detail: ListingDetail }) {
  const groups = Array.from(
    new Set(detail.specifications.map((specification) => specification.group)),
  );

  return (
    <div className="grid gap-8 md:grid-cols-2">
      {groups.map((group) => (
        <section key={group} className="border-t border-midnight/15 pt-5">
          <h3 className="font-display text-2xl text-midnight">{group}</h3>
          <dl className="mt-5 space-y-4">
            {detail.specifications
              .filter((specification) => specification.group === group)
              .map((specification) => (
                <div
                  key={`${specification.group}-${specification.label}`}
                  className="grid gap-1 border-b border-midnight/10 pb-4 sm:grid-cols-[0.8fr_1.2fr] sm:gap-5"
                >
                  <dt className="text-xs text-stone">{specification.label}</dt>
                  <dd className="text-sm leading-6 text-charcoal/75">
                    {specification.value}
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

export function NearbyLandmarks({ detail }: { detail: ListingDetail }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {detail.landmarks.map((landmark) => (
        <li
          key={landmark.id}
          className="flex items-center justify-between gap-4 border border-midnight/12 bg-white p-4"
        >
          <span className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: LANDMARK_COLORS[landmark.category] }}
            />
            <span>
              <span className="block text-sm text-midnight">{landmark.name}</span>
              <span className="mt-1 block text-[10px] uppercase tracking-[0.18em] text-stone">
                {LANDMARK_CATEGORY_LABELS[landmark.category]} · {landmark.distanceKm} km
              </span>
            </span>
          </span>
          <span className="shrink-0 font-sans text-xs text-champagne">
            {landmark.travelTime}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MasterPlan({
  detail,
  propertyName,
}: {
  detail: ListingDetail;
  propertyName: string;
}) {
  return (
    <div className="border border-midnight/15 bg-white p-5 sm:p-7">
      <div className="relative aspect-[900/620] overflow-hidden bg-ivory">
        <Image
          src={detail.masterPlanFile}
          alt={`Fictional concept master plan for ${propertyName}`}
          fill
          unoptimized
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-contain"
        />
      </div>
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-xs leading-6 text-charcoal/55">
          Original schematic generated from demonstration data. It is not an
          approved layout, sanctioned plan, survey or construction drawing.
        </p>
        <a
          href={detail.masterPlanFile}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 border border-midnight/20 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-midnight transition-colors hover:border-champagne"
        >
          <ExternalLink aria-hidden="true" className="h-4 w-4" />
          Open master plan
        </a>
      </div>
    </div>
  );
}

export function BrochureDownload({
  detail,
  propertyName,
}: {
  detail: ListingDetail;
  propertyName: string;
}) {
  return (
    <a
      href={detail.brochureFile}
      download
      className="flex items-center justify-between gap-4 border border-midnight/15 bg-white p-5 transition-colors hover:border-champagne sm:p-6"
    >
      <span>
        <span className="block font-display text-2xl text-midnight">
          Download brochure
        </span>
        <span className="mt-1 block text-xs leading-6 text-charcoal/60">
          Locally generated PDF for {propertyName}. Fictional content, no form
          or network request to a third party.
        </span>
      </span>
      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center bg-midnight text-champagne">
        <Download aria-hidden="true" className="h-5 w-5" />
      </span>
    </a>
  );
}
