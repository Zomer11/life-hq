-- Add status + metadata to work shifts (run if you already applied 001_initial.sql)

alter table work_shifts add column if not exists status text default 'done';
alter table work_shifts add column if not exists transaction_id text;
alter table work_shifts add column if not exists note text default '';

update work_shifts set status = 'done' where status is null;
