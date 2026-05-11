create table users (
  id integer primary key generated always as identity,
  username varchar(80) not null unique,
  password_hash varchar(255) not null,
  role varchar(20) not null check (role in ('PATIENT', 'DOCTOR', 'ADMIN')),
  first_name varchar(80) not null,
  last_name varchar(80) not null,
  email varchar(160) not null unique,
  created_at timestamp default current_timestamp
);

create table doctor_profiles (
  user_id integer primary key references users(id) on delete cascade,
  specialty varchar(120) not null,
  license_number varchar(80) not null unique,
  experience_years integer default 0,
  location varchar(180),
  availability varchar(120)
);

create table patient_profiles (
  user_id integer primary key references users(id) on delete cascade,
  date_of_birth date,
  blood_group varchar(5),
  medical_history text
);

create table appointments (
  id integer primary key generated always as identity,
  patient_id integer not null references users(id) on delete cascade,
  doctor_id integer not null references users(id) on delete cascade,
  scheduled_for timestamp not null,
  reason text,
  status varchar(20) not null default 'REQUESTED'
    check (status in ('REQUESTED', 'CONFIRMED', 'CANCELLED', 'COMPLETED')),
  room_code varchar(80) not null unique,
  created_at timestamp default current_timestamp,
  updated_at timestamp default current_timestamp
);

create table consultation_messages (
  id integer primary key generated always as identity,
  room_code varchar(80) not null,
  sender_id integer not null references users(id) on delete cascade,
  message text not null,
  created_at timestamp default current_timestamp
);

create index idx_appointments_patient on appointments(patient_id);
create index idx_appointments_doctor on appointments(doctor_id);
create index idx_messages_room on consultation_messages(room_code);
