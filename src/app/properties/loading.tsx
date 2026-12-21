import { CatalogueSkeleton } from "@/components/properties/skeletons";

export default function PropertiesLoading() {
  return (
    <main id="main-content" className="pt-36">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-16">
        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.34em] text-stone">
          Elevora · Properties
        </p>
        <h1 className="mt-6 font-display text-5xl text-midnight sm:text-6xl">
          Find your Elevora address.
        </h1>
        <CatalogueSkeleton />
      </div>
    </main>
  );
}
