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
await db.close();
