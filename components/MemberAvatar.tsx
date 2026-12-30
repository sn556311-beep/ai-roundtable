import { MEMBERS } from "@/lib/members";
import type { MemberId } from "@/lib/types";

const SIZES = {
  xs: "h-6 w-6 text-[11px]",
  sm: "h-8 w-8 text-[13px]",
  md: "h-10 w-10 text-[15px]",
  lg: "h-12 w-12 text-[18px]",
} as const;

export default function MemberAvatar({
  id,
  size = "md",
  className = "",
}: {
  id: MemberId;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const member = MEMBERS[id];
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold shadow-sm ring-1 ring-black/30 ${SIZES[size]} ${member.theme.avatar} ${className}`}
    >
      {member.glyph}
    </span>
  );
}
