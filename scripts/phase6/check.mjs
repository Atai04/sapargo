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
await db.close();
