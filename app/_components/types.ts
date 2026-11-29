import type { IdolProfile } from "@/lib/profile";

export type PublicProfile = Omit<IdolProfile, "visual">;

export type DebutResult = {
  profile: PublicProfile;
  image: string;
};
