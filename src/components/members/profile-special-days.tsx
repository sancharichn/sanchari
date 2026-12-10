"use client";

import { useRouter } from "next/navigation";
import { SpecialDaysEditor } from "@/components/calendar/special-days-editor";
import { useSpecialDays } from "@/components/calendar/use-special-days";
import type { SpecialDay } from "@/lib/special-days";

/** "My special days" on the profile: the same list as the calendar, with family birthdays from the profile. */
export function ProfileSpecialDays({ profileDays }: { profileDays: SpecialDay[] }) {
  const router = useRouter();
  const special = useSpecialDays();
  return (
    <SpecialDaysEditor
      days={special.days}
      profileDays={profileDays}
      onProfileDays={() => router.refresh()}
      onChange={special.update}
      saveState={special.saveState}
      signedIn
      onProfilePage
    />
  );
}
