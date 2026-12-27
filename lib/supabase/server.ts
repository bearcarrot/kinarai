import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing.");
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies; refresh sessions in a Route Handler or Proxy.
        }
      },
    },
  });
}


/** Verify the session JWT locally rather than making an Auth network request on each render. */
export async function getCurrentUser(supabase: SupabaseClient) {
 const {data,error}=await supabase.auth.getClaims();
 const claims=data?.claims;
 if(error||typeof claims?.sub!=="string") return null;
 return {id:claims.sub,email:typeof claims.email==="string"?claims.email:null};
}
