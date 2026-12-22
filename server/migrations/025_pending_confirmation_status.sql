alter table booking_requests drop constraint if exists booking_requests_status_check;
alter table booking_requests add constraint booking_requests_status_check
  check (status in (
    'new',
    'contacted',
    'pending_payment',
    'pending_confirmation',
    'confirmed',
    'checked_in',
    'checked_out',
    'cancelled',
    'declined'
  ));

create index if not exists booking_requests_pending_confirmation_idx
  on booking_requests (arrive, depart)
  where status = 'pending_confirmation';

create unique index if not exists booking_requests_pending_confirmation_guest_stay_idx
  on booking_requests (lower(email), arrive, depart)
  where status = 'pending_confirmation';
