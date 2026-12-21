export type EnquiryMode = "enquiry" | "visit";

export interface EnquiryEventDetail {
  listingId: string | null;
  mode: EnquiryMode;
  message?: string;
}

export const ENQUIRY_EVENT = "elevora:enquiry";
export const LOCATION_FILTER_EVENT = "elevora:filter-location";

export function filterByLocation(locality: string) {
  window.dispatchEvent(
    new CustomEvent<{ locality: string }>(LOCATION_FILTER_EVENT, {
      detail: { locality },
    }),
  );
  window.setTimeout(() => {
    document.getElementById("properties")?.scrollIntoView({ behavior: "smooth" });
  }, 60);
}

export function requestLocalEnquiry(detail: EnquiryEventDetail) {
  window.dispatchEvent(new CustomEvent<EnquiryEventDetail>(ENQUIRY_EVENT, { detail }));
  window.setTimeout(() => {
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }, 60);
}

export function requestGeneralEnquiry(mode: EnquiryMode = "enquiry") {
  requestLocalEnquiry({
    listingId: null,
    mode,
    message:
      mode === "visit"
        ? "I would like to schedule a demonstration site visit."
        : "I would like to learn more about the Elevora demonstration collection.",
  });
}