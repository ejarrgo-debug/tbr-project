-- Players can follow each other (and anyone can follow a player's Passport). Safe to run more than once.
alter table public.follows drop constraint if exists follows_target_kind_check;
alter table public.follows add constraint follows_target_kind_check check (target_kind in ('academy','coach','player'));
