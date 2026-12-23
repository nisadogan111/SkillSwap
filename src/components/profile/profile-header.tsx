import { UserAvatar } from "@/components/profile/user-avatar";
import type { PublicProfile } from "@/lib/profile";

const joinedFormatter = new Intl.DateTimeFormat("tr-TR", {
  month: "long",
  year: "numeric",
});

export function ProfileHeader({
  profile,
  actions,
}: {
  profile: PublicProfile;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left">
      <UserAvatar
        name={profile.name}
        avatarUrl={profile.avatarUrl}
        size={112}
      />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">
              {profile.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {profile.location ? `${profile.location} · ` : null}
              {joinedFormatter.format(profile.createdAt)} tarihinden beri üye
            </p>
          </div>
          {actions}
        </div>
        {profile.bio ? (
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground/90 sm:text-base">
            {profile.bio}
          </p>
        ) : (
          <p className="text-sm italic text-muted-foreground">
            Henüz bir biyografi eklenmemiş.
          </p>
        )}
      </div>
    </div>
  );
}
