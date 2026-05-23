-- 预约业务表：用于保存官网预约表单提交的数据。
-- 写入边界：前端提交到后端接口，后端通过 PostgreSQL 连接池写入本表。

create table if not exists public.booking_appointments (
  id uuid primary key default gen_random_uuid(),

  customer_name varchar(50) not null,
  phone varchar(30) not null,
  email varchar(120),

  pet_type varchar(30) not null,
  service_name varchar(50) not null,
  expected_date date not null,
  expected_time_slot varchar(30) not null,
  note text,

  status varchar(20) not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  source varchar(30) not null default 'official_site',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_booking_appointments_expected_date
  on public.booking_appointments (expected_date);

create index if not exists idx_booking_appointments_phone
  on public.booking_appointments (phone);

create index if not exists idx_booking_appointments_status
  on public.booking_appointments (status);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_booking_appointments_updated_at
  on public.booking_appointments;

create trigger trg_booking_appointments_updated_at
before update on public.booking_appointments
for each row
execute function public.set_updated_at();

comment on table public.booking_appointments is '官网预约表单提交记录';
comment on column public.booking_appointments.customer_name is '主人姓名';
comment on column public.booking_appointments.phone is '联系电话';
comment on column public.booking_appointments.email is '邮箱';
comment on column public.booking_appointments.pet_type is '宠物类型';
comment on column public.booking_appointments.service_name is '预约项目';
comment on column public.booking_appointments.expected_date is '期望预约日期';
comment on column public.booking_appointments.expected_time_slot is '期望预约时段';
comment on column public.booking_appointments.note is '备注';
comment on column public.booking_appointments.status is '预约状态';
comment on column public.booking_appointments.source is '预约来源';
