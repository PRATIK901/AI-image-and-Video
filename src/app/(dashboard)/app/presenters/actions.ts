"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppContext } from "@/server/dashboard";

// Favourite presenters (♥ on /app/presenters). Private to each user: the database only lets
// users add / remove their own rows, and only for presenters they can see.

export type FavoriteResult = { ok: true } | { error: string };

/** Marks (favorite = true) or unmarks a presenter as one of the user's favourites. */
export async function setPresenterFavorite(
  presenterId: string,
  favorite: boolean,
): Promise<FavoriteResult> {
  if (!z.uuid().safeParse(presenterId).success) return { error: "Unknown presenter." };
  const { user } = await getAppContext();
  const supabase = await createSupabaseServerClient();

  if (favorite) {
    const { error } = await supabase
      .from("presenter_favorites")
      .insert({ user_id: user.id, presenter_id: presenterId });
    // 23505 = already a favourite (e.g. clicked in two tabs): that's fine
    if (error && error.code !== "23505") {
      console.error("Couldn't add favourite:", error);
      return { error: "Couldn't save your favourite. Please try again." };
    }
  } else {
    const { error } = await supabase
      .from("presenter_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("presenter_id", presenterId);
    if (error) {
      console.error("Couldn't remove favourite:", error);
      return { error: "Couldn't remove your favourite. Please try again." };
    }
  }
  return { ok: true };
}
