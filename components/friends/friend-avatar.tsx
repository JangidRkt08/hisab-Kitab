import { avatarColor } from "@/lib/contact";
import { cn } from "@/lib/utils";

export function FriendAvatar({ name, className }: { name: string; className?: string }) {
  const color = avatarColor(name);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={cn("grid size-10 shrink-0 place-items-center rounded-full font-heading text-sm font-semibold", className)}
      style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}
    >
      {initials}
    </span>
  );
}
