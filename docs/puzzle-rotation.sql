-- Additive migration, no deletion or data reset. Older clients continue to use rotation=0.
alter table public.puzzle_pieces add column if not exists rotation smallint not null default 0 check (rotation between 0 and 3);
