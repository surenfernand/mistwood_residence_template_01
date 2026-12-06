alter table site_settings
  add column if not exists payhere_refund_fee_percent numeric(5,2) not null default 3.5
    check (payhere_refund_fee_percent >= 0 and payhere_refund_fee_percent <= 100),
  add column if not exists payhere_refund_retain_processing_fee boolean not null default true;

update site_settings
   set payhere_refund_fee_percent = 3.5,
       payhere_refund_retain_processing_fee = true
 where id = 1;