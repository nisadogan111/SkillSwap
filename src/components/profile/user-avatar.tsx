"use client";

import * as React from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { isAllowedAvatarUrl } from "@/lib/validations/profile";

type UserAvatarProps = {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase("tr-TR"))
    .join("");
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 96,
  className,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);

  // next/image, next.config'te tanımsız bir host görünce hata fırlatır;
  // bu yüzden izinli olmayan adresler hiç render edilmez.
  const showImage =
    !!avatarUrl && avatarUrl !== failedUrl && isAllowedAvatarUrl(avatarUrl);

  return (
    <div
      className={cn(
        "avatar-rhinestone relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {showImage ? (
        <Image
          src={avatarUrl}
          alt={`${name} profil fotoğrafı`}
          fill
          sizes={`${size}px`}
          className="object-cover"
          onError={() => setFailedUrl(avatarUrl)}
        />
      ) : (
        <span aria-label={`${name} profil fotoğrafı`} role="img">
          {getInitials(name) || "?"}
        </span>
      )}
    </div>
  );
}
