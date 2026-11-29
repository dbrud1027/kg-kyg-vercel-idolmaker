import type { IdolProfile } from "@/lib/profile";

export type PublicProfile = Omit<IdolProfile, "visual">;

export type ConceptId = "teen" | "cute" | "kitsch" | "dark" | "crush" | "dreamy";

export type DebutResult = {
  profile: PublicProfile;
  image: string;
  /** 응원봉 이미지 (생성 실패 시 null) */
  lightstick: string | null;
  concept: ConceptId;
  solo: boolean;
};
