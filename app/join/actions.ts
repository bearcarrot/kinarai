"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function redeemHouseholdInvite(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) redirect("/join/invalid?error=invalid");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { error } = await supabase.from("household_invite_claims").insert({
    token_hash: tokenHash,
    claimed_by: user.id,
  });

  if (error) {
    if (error.message.includes("household_full")) redirect("/join/" + token + "?error=full");
    if (error.message.includes("already_member")) redirect("/join/" + token + "?error=member");
    if (error.message.includes("already_in_household")) redirect("/join/" + token + "?error=other_household");
    if (error.message.includes("invite_invalid_or_expired")) redirect("/join/" + token + "?error=expired");
    redirect("/join/" + token + "?error=invalid");
  }

  revalidatePath("/account");
  revalidatePath("/workspace");
  redirect("/workspace?saved=joined");
}
