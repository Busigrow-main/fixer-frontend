import Link from "next/link";
import { API_BASE_URL } from "@/app/config";
import { JOIN_PATH } from "@/app/lib/hiring";

/** Goes away within a minute when the admin closes the form, or if the API is down. */
async function isHiring() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/hiring/form`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3000),
    });
    return response.ok && ((await response.json()) as { open: boolean }).open;
  } catch {
    return false;
  }
}

export default async function HiringBanner() {
  if (!(await isHiring())) return null;
  // On a desktop the page starts under the fixed top bar, which is 76px high.
  return (
    <section
      aria-label="Hiring"
      className="relative z-10 flex items-center justify-center gap-4 bg-zinc-900 px-5 py-2 text-white md:-mb-10 md:mt-[76px]"
    >
      <h2 className="text-sm font-semibold md:text-[15px]">We are hiring technicians</h2>
      <Link
        href={JOIN_PATH}
        className="inline-flex min-h-9 items-center rounded-lg bg-white px-4 text-sm font-bold text-zinc-900 transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Apply now
      </Link>
    </section>
  );
}
