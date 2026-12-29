-- Security hardening. Run in Supabase: Project → SQL Editor.
--
-- Order:
--   Step 1  now, before deploying the code
--   Step 2  after deploying, then sign out and back in and check the admin tabs still work
--   Step 3  read-only checks


-- ── STEP 1 ──────────────────────────────────────────────────────────────────
-- Replace the email below first. It is deliberately NOT copied from the old flag, because any user
-- could have set that on themselves. If the email matches nobody, everything is rolled back.

begin;

do $$
declare
  admin_emails text[] := array['REPLACE-WITH-YOUR-ADMIN-EMAIL'];
  n integer;
begin
  update auth.users
     set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"is_admin": true}'::jsonb
   where lower(email) in (select lower(e) from unnest(admin_emails) e);
  get diagnostics n = row_count;
  if n <> array_length(admin_emails, 1) then
    raise exception 'Expected % admin account(s) but matched %. Check admin_emails.', array_length(admin_emails, 1), n;
  end if;
end $$;

-- Admin policies: app_metadata (server-only) instead of user_metadata (editable by the user).
drop policy "Admin full access to reports" on media_reports;
create policy "Admin full access to reports" on media_reports for all to authenticated
  using      ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true');

drop policy "Admin full access to submissions" on media_report_submissions;
create policy "Admin full access to submissions" on media_report_submissions for all to authenticated
  using      ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true');

drop policy "Admin full access to facts" on bird_facts;
create policy "Admin full access to facts" on bird_facts for all to authenticated
  using      ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true');

-- Invites: only the sender and the person invited can see or delete one (was: anyone at all).
drop policy "invites_read_all" on friend_invites;
create policy "invites_read_own" on friend_invites for select to authenticated
  using (auth.uid() = from_user_id or lower(to_email) = lower(auth.jwt() ->> 'email'));

drop policy "invites_delete" on friend_invites;
create policy "invites_delete_own" on friend_invites for delete to authenticated
  using (auth.uid() = from_user_id or lower(to_email) = lower(auth.jwt() ->> 'email'));

-- Friendships: only by accepting a live invite addressed to you (was: anyone could befriend anyone,
-- which gives access to their progress).
drop policy "friendships_insert" on friendships;
create policy "friendships_insert_from_invite" on friendships for insert to authenticated
  with check (
    (auth.uid() = user_id_a or auth.uid() = user_id_b)
    and exists (
      select 1 from friend_invites i
      where i.from_user_id = case when auth.uid() = user_id_a then user_id_b else user_id_a end
        and i.from_user_id <> auth.uid()
        and lower(i.to_email) = lower(auth.jwt() ->> 'email')
        and i.status = 'pending'
        and i.expires_at > now()
    )
  );

-- Profiles: yourself and your friends (was: everyone, signed in or not).
drop policy "profiles_read_all" on profiles;
create policy "profiles_read_own_and_friends" on profiles for select to authenticated
  using (
    auth.uid() = id
    or exists (
      select 1 from friendships f
      where (f.user_id_a = auth.uid() and f.user_id_b = profiles.id)
         or (f.user_id_b = auth.uid() and f.user_id_a = profiles.id)
    )
  );

-- Policies do nothing unless row-level security is on. This is harmless where it already is.
alter table bird_progress            enable row level security;
alter table user_settings            enable row level security;
alter table profiles                 enable row level security;
alter table user_blocked_photos      enable row level security;
alter table friend_invites           enable row level security;
alter table friendships              enable row level security;
alter table media_reports            enable row level security;
alter table media_report_submissions enable row level security;
alter table feedback                 enable row level security;
alter table user_field_ids           enable row level security;
alter table user_field_id_details    enable row level security;
alter table notifications            enable row level security;
alter table bird_facts               enable row level security;
alter table user_achievements        enable row level security;
alter table regional_presence        enable row level security;
alter table regional_presence_meta   enable row level security;
-- Backend only, so no policies:
alter table mailouts                 enable row level security;
alter table id_tips                  enable row level security;
alter table id_tip_reports           enable row level security;
alter table species_photos           enable row level security;

commit;


-- ── STEP 2 (after deploying) ────────────────────────────────────────────────
-- Remove the old flag from every account. Run the first check in step 3 BEFORE this.

-- update auth.users set raw_user_meta_data = raw_user_meta_data - 'is_admin' where raw_user_meta_data ? 'is_admin';


-- ── STEP 3: checks (read-only) ──────────────────────────────────────────────

-- Who has the old flag? Anyone you don't recognise gave it to themselves.
select id, email, created_at, last_sign_in_at from auth.users where raw_user_meta_data ->> 'is_admin' = 'true';

-- Who is an admin now?
select id, email from auth.users where raw_app_meta_data ->> 'is_admin' = 'true';

-- Public tables still without row-level security (should return nothing).
select relname from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;

-- Stored photos looked up under something that isn't a scientific name. Rows aren't necessarily
-- tampered with, but are worth a look.
select species_code, source, sci_name, checked_at from species_photos
where sci_name !~ '^[A-Z][a-z]+ [a-z-]+$';
