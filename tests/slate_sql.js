// SQL behaviour of supabase/slate.sql against the local stand-in (Postgres 16, Supabase roles).
// Run: node tests/slate_sql.js   (local Postgres 16; see supa-standin.js for PGHOST/PGPORT)
const S = require('./supa-standin.js');

let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' (' + detail + ')' : '')); if (!ok) failures++; }
async function fails(p) { try { await p; return false; } catch (e) { return e.code || e.message || true; } }

(async function () {
  const sb = await S.start();
  const A = await sb.addUser('a@example.com'), B = await sb.addUser('b@example.com'), H = await sb.addUser('hub@example.com', 'pw');
  const push = function (uid, app, rows) { return sb.asUser(uid, function (c) { return c.query('select public.push_slate($1,$2::jsonb) r', [app, JSON.stringify(rows)]); }).then(function (r) { return r.rows[0].r; }); };
  const sel = function (uid, where) { return sb.asUser(uid, function (c) { return c.query('select store,id,data,deleted,u::float8 u,device from public.slate_records ' + (where || '') + ' order by store,id'); }).then(function (r) { return r.rows; }); };

  let r = await push(A, 'tax-office', [{ store: 'log', id: 'e1', data: { min: 9 }, u: 100, device: 'd1' }, { store: 'set', id: 'main', data: { rate: 30 }, u: 100, device: 'd1' }]);
  check('push 2 new rows -> saved 2', r.saved === 2 && r.refused.length === 0, JSON.stringify(r));
  r = await push(A, 'tax-office', [{ store: 'set', id: 'main', data: { rate: 1 }, u: 50, device: 'd9' }]);
  check('older u refused, cloud copy returned', r.saved === 0 && r.refused.length === 1 && r.refused[0].data.rate === 30 && Number(r.refused[0].u) === 100, JSON.stringify(r));
  r = await push(A, 'tax-office', [{ store: 'set', id: 'main', data: { rate: 31 }, u: 100, device: 'd2' }]);
  check('same u, higher device wins', r.saved === 1);
  r = await push(A, 'tax-office', [{ store: 'set', id: 'main', data: { rate: 2 }, u: 100, device: 'd0' }]);
  check('same u, lower device refused', r.saved === 0 && r.refused[0].data.rate === 31);
  r = await push(A, 'tax-office', [{ store: 'log', id: 'e1', deleted: true, data: { min: 9 }, u: 200, device: 'd1' }]);
  const tomb = await sel(A, "where id='e1'");
  check('tombstone: deleted, data cleared', r.saved === 1 && tomb[0].deleted === true && tomb[0].data === null, JSON.stringify(tomb));
  await push(A, 'blue-team-arcade', [{ store: 'card', id: 'aes', data: { box: 3 }, u: 1000, device: 'd1' }]);

  const seqs = await sb.rows("where app='tax-office'");
  check('trigger sets seq + synced_at', seqs.every(function (x) { return Number(x.seq) > 0 && x.synced_at; }));

  check('user B sees none of A\'s rows', (await sel(B)).length === 0);
  await push(B, 'tax-office', [{ store: 'set', id: 'main', data: { rate: 99 }, u: 1, device: 'x' }]);
  const aSet = await sel(A, "where store='set'");
  check('B pushing the same id makes B\'s own row; A unchanged', aSet.length === 1 && aSet[0].data.rate === 31, JSON.stringify(aSet));
  check('B cannot insert a row as A (RLS)', !!(await fails(sb.asUser(B, function (c) { return c.query("insert into public.slate_records (user_id, app, store, id, data, u) values ($1,'tax-office','log','x','{}',1)", [A]); }))));
  const upd = await sb.asUser(B, function (c) { return c.query("update public.slate_records set data='{\"rate\":0}' where user_id=$1", [A]); });
  check('B cannot update A\'s rows (0 rows)', upd.rowCount === 0);
  check('nobody can delete (no grant)', !!(await fails(sb.asUser(A, function (c) { return c.query('delete from public.slate_records'); }))));

  check('hub without a grant sees nothing', (await sel(H)).length === 0);
  await sb.db.query("insert into public.slate_grants (owner, grantee, app) values ($1,$2,'tax-office')", [A, H]);
  const hv = await sel(H);
  check('hub with a tax-office grant reads A\'s tax rows only', hv.length === 2 && hv.every(function (x) { return x.store !== 'card'; }), JSON.stringify(hv.map(function (x) { return x.store + '/' + x.id; })));
  const hu = await sb.asUser(H, function (c) { return c.query("update public.slate_records set data='{}' where user_id=$1", [A]); });
  check('hub cannot write A\'s rows', hu.rowCount === 0);
  check('hub cannot grant itself more', !!(await fails(sb.asUser(H, function (c) { return c.query("insert into public.slate_grants values ($1,$2,'blue-team-arcade')", [A, H]); }))));

  check('anon cannot read slate_records', !!(await fails(sb.asUser(null, function (c) { return c.query('select * from public.slate_records'); }, 'anon'))));
  check('anon cannot call push_slate', !!(await fails(sb.asUser(null, function (c) { return c.query("select public.push_slate('tax-office','[]')"); }, 'anon'))));
  check('signed-out authenticated call refused', !!(await fails(sb.asUser('', function (c) { return c.query("select public.push_slate('tax-office','[]')"); }))));
  check('bad app name refused', !!(await fails(push(A, 'Bad App!', [{ store: 'x', id: '1', data: {}, u: 1 }]))));
  check('more than 500 rows refused', !!(await fails(push(A, 'tax-office', Array.from({ length: 501 }, function (_, i) { return { store: 'log', id: 'n' + i, data: {}, u: 1 }; })))));
  check('oversized record refused (16 KB cap)', !!(await fails(push(A, 'tax-office', [{ store: 'log', id: 'big', data: { s: 'x'.repeat(40000) + Math.random() }, u: 1 }]))));

  await sb.db.query("delete from auth.users where email='b@example.com'");
  check('deleting a user deletes their rows', (await sb.rows("where app='tax-office'")).every(function (x) { return x.user_id !== B; }));

  await sb.stop();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exit(failures ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
