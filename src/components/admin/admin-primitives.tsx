"use client";

import { Search, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-stone">
          {eyebrow}
        </p>
        <h1 className="mt-3 font-display text-4xl text-midnight sm:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-2xl text-sm leading-7 text-charcoal/65">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function AdminSearch({
  value,
  onChange,
  placeholder,
  label = "Search",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label?: string;
}) {
  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="pl-11"
      />
    </div>
  );
}

export function AdminPagination({
  page,
  totalPages,
  onChange,
  totalItems,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  totalItems: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-col items-center justify-between gap-4 border-t border-midnight/10 px-6 py-5 sm:flex-row">
      <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone">
        Page {page} of {totalPages} · {totalItems} records
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-10 items-center gap-2 border border-midnight/20 px-3 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-midnight disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Previous
        </button>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-10 items-center gap-2 border border-midnight/20 px-3 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-midnight disabled:opacity-40"
        >
          Next
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function AdminDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="bg-midnight px-6 py-7 text-ivory sm:px-9">
          <DialogHeader>
            <DialogTitle className="font-display text-4xl">{title}</DialogTitle>
            {description ? (
              <DialogDescription className="mt-2 text-sm text-ivory/60">
                {description}
              </DialogDescription>
            ) : null}
          </DialogHeader>
        </div>
        <div className="p-6 sm:p-9">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  return (
    <AdminDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
    >
      <p className="text-sm leading-7 text-charcoal/70">
        This action updates the demonstration data immediately. In local demo
        mode the change is stored in this browser. In Supabase mode the change
        is authorized by database policies.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="dark"
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
      </div>
    </AdminDialog>
  );
}

export function AddButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <Button type="button" variant="dark" onClick={onClick}>
      <Plus aria-hidden="true" className="h-4 w-4" />
      {label}
    </Button>
  );
}

export function AdminEmpty({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-display text-3xl text-midnight">{title}</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-charcoal/60">
        {description}
      </p>
    </div>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center border border-midnight/20 text-midnight hover:border-champagne",
      )}
    >
      <X aria-hidden="true" className="h-4 w-4" />
    </button>
  );
}

export { Button };