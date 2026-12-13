import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const ids = [1, 2, 3, 4].map((i) => "00000000-0000-4000-8000-00000000000" + i);
let [owner, user, id, other] = ids;
await db.exec(`create schema auth; create role anon; create role authenticated; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${owner}'),('${user}'),('${other}');`);
await db.exec(
  fs.readFileSync(
    new URL(
      "../../packages/db/supabase/migrations/20261213000014_phase6_transport_and_guides.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
await db.exec(`insert into travel_services(id,provider,kind,name,city,description,languages,daily_kgs,hourly_kgs,published)
values ('${id}','${owner}','guides','Test','Test','Test','{en}',3000,500,true);
set role authenticated; set test.uid='${user}';`);
const book = (date, price) =>
  db.query(
    `select request_service('${id}',now() + interval '${date}','hour',2,'12345678',${price})`,
  );
await assert.rejects(book("2 days", 1));
await assert.rejects(book("-1 day", 1000));
await book("2 days", 1000);
await assert.rejects(
  db.query(
    `select request_service('${id}',starts_at,'hour',2,'12345678',1000) from service_requests`,
  ),
  { code: "23505" },
);
await book("49 hours", 1000);
await assert.rejects(db.exec("insert into service_requests default values"));
await db.exec(`set test.uid='${other}'`);
assert.equal((await db.query("select * from service_requests")).rows.length, 0);
await db.exec(`set test.uid='${owner}'`);
assert.equal((await db.query("select * from service_requests")).rows.length, 2);
await db.exec(
  "update service_requests set status='accepted' where starts_at=(select min(starts_at) from service_requests)",
);
await assert.rejects(
  db.exec(
    "update service_requests set status='accepted' where status='pending'",
  ),
);
await db.exec(
  "update service_requests set status='declined' where status='pending'",
);
assert.deepEqual(
  (
    await db.query("select status from service_requests order by starts_at")
  ).rows.map((r) => r.status),
  ["accepted", "declined"],
);
await db.exec(`reset role;
insert into travel_services(id,provider,kind,name,city,description,seats,daily_kgs,published)
values ('${other}','${owner}','car-rental','Test','Test','Test',5,3000,true);
set role authenticated; set test.uid='${user}';`);
await assert.rejects(
  db.query(
    `select request_service('${other}',now()+interval '1 day','hour',1,'12345678',3000)`,
  ),
);
await db.query(
  `select request_service('${other}',now()+interval '1 day','day',3,'12345678',9000)`,
);
assert.equal(
  (await db.query("select total_kgs from service_requests where unit='day'"))
    .rows[0].total_kgs,
  9000,
);
console.log("SQL checks passed");
// Simulate separate company, traveler and administrator identities.
await db.exec(`reset role;
create table tour_companies(owner_user_id uuid primary key,company_name text,status text);
insert into tour_companies values ('${owner}','Company','pending');
create function public.is_admin() returns boolean language sql as $$ select auth.uid()='${other}'::uuid $$;`);
await db.exec(
  fs.readFileSync(
    new URL(
      "../../packages/db/supabase/migrations/20261213000015_service_intake.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
const submitGuide =
  "select submit_service('guides','Test Guide','Bishkek','Walking tour',4000,500,null,array['tr','en']) as id";
await db.exec(`set role authenticated; set test.uid='${owner}'`);
await assert.rejects(db.query(submitGuide), /Company approval required/);
await db.exec(
  "reset role; update tour_companies set status='approved'; set role authenticated",
);
const draft = (await db.query(submitGuide)).rows[0].id;
await assert.rejects(db.query(submitGuide), /Duplicate listing/);
await assert.rejects(
  db.query(
    "select submit_service('car-rental','SUV','Osh','Four wheel drive',2000,null,0,'{}')",
  ),
);
await db.query(
  "select submit_service('car-rental','SUV','Osh','Four wheel drive',2000,null,5,'{}')",
);
assert.equal(
  (
    await db.query(
      "select count(*)::int as n from service_workspace() where not published",
    )
  ).rows[0].n,
  2,
);
const publish = `select set_service_visibility('${draft}',true)`;
await assert.rejects(db.query(publish), /Admin required/);
await db.exec("reset role; set role anon");
await assert.rejects(db.query("select * from service_workspace()"));
const visible = () =>
  db.query(`select id from travel_services where id='${draft}'`);
assert.equal((await visible()).rows.length, 0);
await db.exec(`reset role; set role authenticated; set test.uid='${user}'`);
assert.equal(
  (await db.query("select * from service_workspace()")).rows.length,
  0,
);
const request = `select request_service('${draft}',now()+interval '3 days','hour',2,'12345678',1000)`;
await assert.rejects(db.query(request), /Unavailable/);
await db.exec(`set test.uid='${other}'`);
await db.query(publish);
await db.exec("reset role; set role anon");
assert.equal((await visible()).rows.length, 1);
await db.exec(`reset role; set role authenticated; set test.uid='${user}'`);
await db.query(request);
await db.exec(
  `set test.uid='${owner}'; update service_requests set status='accepted' where service_id='${draft}'; set test.uid='${user}'`,
);
assert.equal(
  (
    await db.query(
      `select status from service_requests where service_id='${draft}'`,
    )
  ).rows[0].status,
  "accepted",
);
await db.exec(
  `set test.uid='${other}';select set_service_visibility('${draft}',false);set test.uid='${user}'`,
);
await assert.rejects(db.query(request), /Unavailable/);
console.log("Service intake and reservation lifecycle passed");
await db.exec(`reset role; create role service_role;
alter table tour_companies add column commission_rate numeric default 12.5;
update travel_services set published=true where id='${draft}';`);
await db.exec(
  fs.readFileSync(
    new URL(
      "../../packages/db/supabase/migrations/20261213000016_booking_lifecycle.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
const asUser = (who) =>
  db.exec(`reset role; set role authenticated; set test.uid='${who}'`);
const slot = "date_trunc('day',now()) + interval '10 days 3 hours'";
const reserve = (h = 0) =>
  db.query(
    `select request_service('${draft}',${slot}+interval '${h} hours','hour',2,'12345678',1000) id`,
  );
await asUser(user);
const first = (await reserve()).rows[0].id;
const details = async (ref) =>
  (
    await db.query(
      `select *,hold_until>now() locked from service_requests where id='${ref}'`,
    )
  ).rows[0];
assert.equal((await details(first)).locked, true);
assert.equal(Number((await details(first)).fee_kgs), 125);
await asUser(other);
await assert.rejects(reserve(1), /Slot unavailable/);
const next = (await reserve(2)).rows[0].id;
const cancel = (ref) => db.query(`select cancel_service('${ref}')`);
await assert.rejects(cancel(first));
await cancel(next);
const block = (b) =>
  db.query(`select block_service_day('${draft}',(${slot})::date,${b})`);
await assert.rejects(block(true));
await asUser(owner);
await assert.rejects(block(true), /Occupied/);
assert.equal(
  (await db.query(`select * from service_alerts where request_id='${first}'`))
    .rows.length,
  1,
);
await db.exec(
  `reset role; update service_requests set hold_until=now()-interval '1 minute' where id='${first}'`,
);
await asUser(other);
const second = (await reserve(1)).rows[0].id;
await asUser(owner);
const accept = (ref) =>
  db.exec(`update service_requests set status='accepted' where id='${ref}'`);
await assert.rejects(accept(first), /Slot unavailable/);
await accept(second);
await asUser(user);
await cancel(first);
await db.exec(
  `reset role;insert into service_charges(request_id,usd_cents,kgs_per_usd) values ('${second}',1150,86.9565)`,
);
const money = (ev, cents = 1150) =>
  db.query(
    `select service_money('${second}','${ev}','pi_test',${cents},'re_test') state`,
  );
await asUser(other);
await assert.rejects(money("paid"));
await db.exec("reset role;set role service_role");
await assert.rejects(money("paid", 100), /mismatch/);
await money("paid");
await money("paid");
await asUser(other);
await cancel(second);
assert.equal((await details(second)).payment_state, "refund_due");
await db.exec("reset role;set role service_role");
await money("refunding");
await money("refunded");
await money("paid");
await asUser(owner);
assert.equal((await details(second)).payment_state, "refunded");
await block(true);
await asUser(user);
await assert.rejects(reserve(), /Slot unavailable/);
await asUser(owner);
await block(false);
await asUser(user);
const again = (await reserve()).rows[0].id;
await asUser(owner);
await accept(again);
await cancel(again);
await db.exec(
  `reset role;insert into service_charges(request_id,usd_cents,kgs_per_usd) values ('${again}',1150,86.9565);set role service_role;`,
);
assert.equal(
  (
    await db.query(
      `select service_money('${again}','paid','pi_late',1150,null) state`,
    )
  ).rows[0].state,
  "refund_due",
);
console.log(
  "Phase 8 holds, conflicts, fees, alerts, cancellations, late payments and refunds passed",
);
await db.exec(`reset role;
create table public.profiles(id uuid primary key, role text,full_name text,phone text,preferred_locale text,preferred_currency text,telegram_chat_id text);
grant select,update on public.profiles to authenticated;
alter table public.tour_companies add column id uuid unique default gen_random_uuid(),add column business_type text,add column contact_name text,add column phone_whatsapp text,add column instagram_handle text,add column telegram_chat_id text,add column city text;
grant select,insert,update on public.tour_companies to authenticated;
insert into profiles(id,role) values ('${user}','tourist');
`);
await db.exec(
  fs.readFileSync(
    new URL(
      "../../packages/db/supabase/migrations/20261213000017_operations.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
const company = (await db.query("select id from tour_companies")).rows[0].id;
const review = (decision, docs) =>
  db.query(
    `select review_business('${company}','${decision}',true,${docs},'Fixture review')`,
  );
await asUser(user);
await assert.rejects(db.exec("update profiles set role='admin'"));
await db.exec("update profiles set full_name='Fixture'");
await assert.rejects(db.query("select operations_report()"));
await assert.rejects(review("rejected", true));
await assert.rejects(db.exec("update tour_companies set status='approved'"));
await asUser(owner);
const code = (await db.query("select booking_channel('link') as code")).rows[0]
  .code;
await assert.rejects(db.query("select * from claim_booking_alerts()"));
await db.exec("reset role;set role service_role");
const linkChat = () =>
  db.query(`select connect_booking_channel('${code}',123456) as ok`);
assert.equal((await linkChat()).rows[0].ok, true);
assert.equal((await linkChat()).rows[0].ok, false);
await asUser(user);
await reserve(6);
await db.exec("reset role;set role service_role");
const alerts = await db.query("select * from claim_booking_alerts()");
assert.equal(alerts.rows.length, 1);
assert.equal(alerts.rows[0].chat_id, "123456");
assert.equal(
  (await db.query("select * from claim_booking_alerts()")).rows.length,
  0,
);
await asUser(owner);
await db.query("select booking_channel('disable')");
await asUser(other);
const report = (await db.query("select operations_report() as report")).rows[0]
  .report;
assert.equal(report.months.length, 12);
assert.equal(
  report.months.reduce((n, m) => n + m.refunded, 0),
  1150,
);
await review("rejected", true);
await assert.rejects(review("approved", false));
await review("approved", true);
assert.equal((await db.query("select * from company_reviews")).rows.length, 2);
await asUser(user);
assert.equal((await db.query("select * from company_reviews")).rows.length, 0);
console.log(
  "Phase 9 reports, role isolation, review trail and private Telegram queue passed",
);
await db.close();
