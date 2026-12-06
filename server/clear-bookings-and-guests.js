import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required.");

const confirm = process.env.CONFIRM_CLEAR_BOOKINGS;
if (confirm !== "yes") {
  throw new Error(
    "Refusing to run without CONFIRM_CLEAR_BOOKINGS=yes. This deletes all bookings, booking requests, guest accounts, and enquiries.",
  );
}

const tables = [
  "booking_refunds",
  "bookings",
  "booking_requests",
  "guest_sessions",
  "guest_setup_tokens",
  "guest_users",
  "enquiries",
];

async function countAll(client) {
  const out = {};
  for (const table of tables) {
    const { rows } = await client.query(`select count(*)::int as n from ${table}`);
    out[table] = rows[0].n;
  }
  const notif = await client.query(
    `select count(*)::int as n from admin_notification_events
       where entity_type in ('booking', 'booking_request', 'enquiry', 'payment')
          or type ilike '%booking%' or type ilike '%enquiry%' or type ilike '%payment%'`,
  );
  out.admin_notification_events_booking_related = notif.rows[0].n;
  const reviews = await client.query(
    `select count(*)::int as n from social_entries where booking_id is not null or guest_email is not null`,
  );
  out.social_entries_guest_linked = reviews.rows[0].n;
  return out;
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const before = await countAll(client);
  console.log("Before:", JSON.stringify(before, null, 2));

  await client.query("begin");

  await client.query("delete from booking_refunds");
  await client.query("delete from bookings");
  await client.query("delete from booking_requests");
  await client.query("delete from guest_sessions");
  await client.query("delete from guest_setup_tokens");
  await client.query("delete from guest_users");
  await client.query("delete from enquiries");

  await client.query(
    `delete from admin_notification_reads
       where event_id in (
         select id from admin_notification_events
          where entity_type in ('booking', 'booking_request', 'enquiry', 'payment')
             or type ilike '%booking%' or type ilike '%enquiry%' or type ilike '%payment%'
       )`,
  );
  await client.query(
    `delete from admin_notification_events
       where entity_type in ('booking', 'booking_request', 'enquiry', 'payment')
          or type ilike '%booking%' or type ilike '%enquiry%' or type ilike '%payment%'`,
  );

  await client.query(`delete from social_entries where booking_id is not null or guest_email is not null`);

  await client.query(
    `select setval(pg_get_serial_sequence('booking_requests', 'id'), coalesce((select max(id) from booking_requests), 1), (select count(*) > 0 from booking_requests))`,
  );
  await client.query(
    `select setval(pg_get_serial_sequence('bookings', 'id'), coalesce((select max(id) from bookings), 1), (select count(*) > 0 from bookings))`,
  );
  await client.query(
    `select setval(pg_get_serial_sequence('enquiries', 'id'), coalesce((select max(id) from enquiries), 1), (select count(*) > 0 from enquiries))`,
  );

  await client.query("commit");

  const after = await countAll(client);
  console.log("After:", JSON.stringify(after, null, 2));
  console.log("Done. Admins, rates, gallery, site_settings, and availability blocks were not changed.");
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}