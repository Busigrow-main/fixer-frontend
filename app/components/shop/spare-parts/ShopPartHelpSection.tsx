"use client";

import { ArrowRight, CircleHelp, X } from "lucide-react";
import ShopPartHelpForm from "@/app/components/ShopPartHelpForm";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/app/components/ui/dialog";

export default function ShopPartHelpSection() {
  return (
    <Dialog>
      <section
        id="part-help"
        aria-label="Get help identifying a spare part"
        className="mx-auto mt-5 flex w-full max-w-3xl flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CircleHelp className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-zinc-950 sm:text-base">
              Can&apos;t find the spare part you need?
            </h2>
            <p className="mt-1 text-xs leading-5 text-zinc-600 sm:text-sm">
              No SKU needed. Describe the part and our team will help identify it.
            </p>
          </div>
        </div>

        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-end rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 active:scale-[0.99] sm:self-auto"
          >
            Get part help
            <ArrowRight className="h-4 w-4" />
          </button>
        </DialogTrigger>
      </section>

      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-[28px] border-0 bg-transparent p-0 shadow-none sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)]"
      >
        <DialogTitle className="sr-only">Get help identifying a spare part</DialogTitle>
        <DialogDescription className="sr-only">
          Tell us about your appliance and the part you need. A SKU is optional.
        </DialogDescription>
        <DialogClose asChild>
          <button
            type="button"
            aria-label="Close part help form"
            className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-zinc-600 shadow-sm ring-1 ring-zinc-200 transition hover:bg-white hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <X className="h-5 w-5" />
          </button>
        </DialogClose>
        <ShopPartHelpForm />
      </DialogContent>
    </Dialog>
  );
}
