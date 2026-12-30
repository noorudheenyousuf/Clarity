-- Google connection for editing events; the token is encrypted by the server.
alter table public.calendar_feeds add column if not exists refresh_token text;
alter table public.calendar_feeds alter column url drop not null;
