-- If someone else signs up first with your email and a password of theirs, that password
-- must not start working when you later prove the address is yours with a code.
create or replace function private.clear_unproven_password() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    new.encrypted_password := '';
  end if;
  return new;
end $$;
revoke all on function private.clear_unproven_password() from public;
create trigger clear_unproven_password before update on auth.users
  for each row execute function private.clear_unproven_password();
