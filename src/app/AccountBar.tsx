import { createClient } from "@/lib/supabase/server";

// Top bar: who's logged in, as what role, and a log out button.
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
    <div className="account-bar">
      <span>
        {profile ? `${profile.full_name} (${profile.role})` : user.email}
      </span>
      <form action="/auth/signout" method="post">
        <button type="submit">Log out</button>
      </form>
    </div>
  );
}
