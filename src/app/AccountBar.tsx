import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

// Top bar: the ClientSync brand, who's logged in (and as what role), and Log out.
// Shows nothing on the login page (no user yet).
export default async function AccountBar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  return (
    <header className="topbar">
      <Link href="/" className="brand">
        <span className="brand-mark">▶</span> ClientSync
      </Link>
      <div className="topbar-right">
        <span className="who">
          {profile ? profile.full_name : user.email}
          {profile && <span className={`role role-${profile.role}`}>{profile.role}</span>}
        </span>
        <form action="/auth/signout" method="post">
          <button type="submit" className="ghost">
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
