-- Clears all bookings, requests, guest accounts, and enquiries. Safe to run on production
-- when resetting test data. Does not touch admins, site_settings, rates, or gallery.
begin;

delete from booking_refunds;
delete from bookings;
delete from booking_requests;
delete from guest_sessions;
delete from guest_setup_tokens;
delete from guest_users;
delete from enquiries;

delete from admin_notification_reads
 where event_id in (
   select id from admin_notification_events
    where entity_type in ('booking', 'booking_request', 'enquiry', 'payment')
       or type ilike '%booking%' or type ilike '%enquiry%' or type ilike '%payment%'
 );

delete from admin_notification_events
 where entity_type in ('booking', 'booking_request', 'enquiry', 'payment')
    or type ilike '%booking%' or type ilike '%enquiry%' or type ilike '%payment%';

delete from social_entries where booking_id is not null or guest_email is not null;

select setval(pg_get_serial_sequence('booking_requests', 'id'), coalesce((select max(id) from booking_requests), 1), (select count(*) > 0 from booking_requests));
select setval(pg_get_serial_sequence('bookings', 'id'), coalesce((select max(id) from bookings), 1), (select count(*) > 0 from bookings));
select setval(pg_get_serial_sequence('enquiries', 'id'), coalesce((select max(id) from enquiries), 1), (select count(*) > 0 from enquiries));

commit;