"use client";

import { useMemo } from "react";
import ReactNiceAvatar from "react-nice-avatar";
import {
  AvatarData,
  getDefaultAvatarForName,
  getNiceAvatarConfig,
} from "@/lib/avatar";

const SIZE_CLASSES = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-20 w-20",
  full: "h-full w-full",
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
  const isUpload =
    avatar?.kind === "upload" && avatar.dataUrl.startsWith("data:image/");

  const niceConfig = useMemo(() => {
    if (isUpload) return null;
    const preset =
      avatar?.kind === "preset" ? avatar : getDefaultAvatarForName(name);
    return getNiceAvatarConfig(preset.presetId, preset.bgColor);
  }, [avatar, isUpload, name]);

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-full border border-border/60 bg-muted ${SIZE_CLASSES[size]} ${className}`}
    >
      {isUpload && avatar?.kind === "upload" ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={avatar.dataUrl}
          alt={name}
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : niceConfig ? (
        <ReactNiceAvatar
          className="h-full w-full"
          shape="circle"
          {...niceConfig}
        />
      ) : null}
    </div>
  );
}
