"use client";

import { useMemo } from "react";
import { AvatarData, resolveAvatarSrc } from "@/lib/avatar";

const SIZE_CLASSES = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-20 w-20",
} as const;

interface AvatarProps {
  name: string;
  avatar?: AvatarData;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

export function Avatar({
  name,
  avatar,
  size = "md",
  className = "",
}: AvatarProps) {
  const src = useMemo(() => resolveAvatarSrc(name, avatar), [name, avatar]);

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-full border border-border/60 bg-muted ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={name}
        className="h-full w-full object-cover"
        draggable={false}
      />
    </div>
  );
}
