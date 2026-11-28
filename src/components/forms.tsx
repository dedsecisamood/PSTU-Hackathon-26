"use client";

import { useFormStatus } from "react-dom";
import { buttonClass } from "./ui";
import type { ReactNode } from "react";

export function SubmitButton({
  children,
  pending,
  variant = "primary",
  size = "lg",
  className = "w-full",
  confirm,
  name,
  value,
}: {
  children: ReactNode;
  pending: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
  className?: string;
  confirm?: string;
  name?: string;
  value?: string;
}) {
  const status = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={status.pending}
      aria-busy={status.pending}
      className={buttonClass(variant, size, className)}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {status.pending ? (
        <>
          <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
          {pending}
        </>
      ) : (
        children
      )}
    </button>
  );
}
