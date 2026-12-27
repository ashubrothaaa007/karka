// No network, credentials, host mounts or image pulls. The whole cluster is discarded.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const suite = read('tests/sarvam-credits.sql')
const include = suite.match(/^\\i (supabase\/migrations\/\d+_karka_sarvam_credits\.sql)$/m)
if (!include) throw Error('Missing credits migration in rollback suite')
const setup = suite.slice(0, include.index) + read(include[1])
const products = ['chat','stt','tts','translate','document','prism','embeddings','dictate','agent','studio','cowork']
const replay = "'00000000-0000-0000-0000-000000000001'"

// Sequence changes are visible outside transactions. Make all independent
// connections reach this barrier before they compete for the same budget.
function race(name, id, micros, expected) {
  const workers = products.map((product, i) => `
sql > /tmp/result${i} <<'SQL' &
begin;
set local statement_timeout = '15s';
do $$
begin
  perform nextval('arrivals');
  while (select last_value from arrivals) < ${products.length} loop
    perform pg_sleep(0.005);
  end loop;
end;
$$;
set local role service_role;
select public.karka_reserve_credits(${id}, '${product}', ${micros})::int;
commit;
SQL
pid${i}=$!`)
  return `
echo 'alter sequence arrivals restart with 1;' | sql
${workers.join('\n')}
${workers.map((_, i) => 'wait "$pid' + i + '"').join('\n')}
actual=$(cat ${workers.map((_, i) => '/tmp/result' + i).join(' ')} | sort | xargs)
if [ "$actual" != "${[...Array(products.length-expected).fill(0), ...Array(expected).fill(1)].join(' ')}" ]; then
  echo "FAIL ${name}, expected ${expected} admissions, got [$actual]" >&2
  exit 1
fi
echo 'PASS ${name}'`
}

const script = `
initdb -D /tmp/db --auth-local=trust --auth-host=reject >/dev/null
start_db() {
  pg_ctl -D /tmp/db -o "-k /tmp -c listen_addresses='' -c shared_buffers=16MB" -l /tmp/postgres.log -w start >/dev/null
}
stop_db() { pg_ctl -D /tmp/db -m fast -w stop >/dev/null; }
sql() { psql -X -w -h /tmp -d postgres -qAt -v ON_ERROR_STOP=1; }
start_db
trap stop_db EXIT
sql >/dev/null <<'SQL'
${setup + suite.slice(include.index + include[0].length)}
SQL
echo 'PASS service-only RPC, no direct grants, validation, exact cap, rollback and missing ledger'
sql >/dev/null <<'SQL'
${setup}
create sequence arrivals;
commit;
SQL
${race('one request ID across eleven products', replay, 1, 1)}
stop_db
start_db
${race('replay remains blocked after PostgreSQL restart', replay, 1, 0)}
sql >/dev/null <<'SQL'
set role service_role;
do $$
begin
  if public.karka_reserve_credits(gen_random_uuid(),'chat',999999998) is not true
  then raise exception 'Unexpected opening reserve'; end if;
end;
$$;
SQL
${race('eleven workers competing for the last microcredit', 'gen_random_uuid()', 1, 1)}
stop_db
start_db
${race('exhaustion survives restart', 'gen_random_uuid()', 1, 0)}
sql <<'SQL'
do $$
begin
  if (select reserved_micros from karka_billing.sarvam_budget) is distinct from 1000000000
    or (select sum(micros) from karka_billing.sarvam_reservations) is distinct from 1000000000
    or (select count(*) from karka_billing.sarvam_reservations) <> 3
  then raise exception 'Final ledger mismatch'; end if;
end;
$$;
SQL
echo 'PASS exactly 1,000 credits reserved in three committed records'
`

const result = spawnSync('docker', [
  'run', '--rm', '-i', '--pull=never', '--network', 'none', '--read-only',
  '--tmpfs', '/tmp:rw,nosuid,nodev,size=256m,mode=1777', '--user', 'postgres',
  '--entrypoint', 'sh', 'postgres:16-alpine', '-eu',
], { input: script, stdio: ['pipe', 'inherit', 'inherit'] })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
