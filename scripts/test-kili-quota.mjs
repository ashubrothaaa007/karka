// Run with node scripts/test-kili-quota.mjs. Requires the image already cached.
// All SQL, data and independent psql connections stay in one disposable container.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const suite = read('tests/kili-quota.sql')
const include = suite.match(/^\\i (supabase\/migrations\/\d+_karka_kili_session\.sql)$/m)
if (!include) throw Error('Expected the Kili quota migration in the rollback suite')
const setup = suite.slice(0, include.index) + read(include[1])
const fullSuite = setup + suite.slice(include.index + include[0].length)
const account = `set local role authenticated;
set local test.uid = '00000000-0000-0000-0000-000000000001';`
const call = n => `public.karka_kili_session('call',
  to_char(clock_timestamp() at time zone 'Asia/Kolkata','YYYY-MM-DD') ||
  '/00000000-0000-0000-0000-0000000000a${n}', 'ta', 'day')`
const turn = n => `public.karka_kili_session('turn',
  to_char(clock_timestamp() at time zone 'Asia/Kolkata','YYYY-MM-DD') ||
  '/00000000-0000-0000-0000-00000000000${n}', 'ml', 'free')`

function race(name, used, starts, expected) {
  // Sequences advance outside transaction visibility. Every worker waits for
  // the last arrival before competing on the same account row.
  const workers = starts.map((start, i) => `
sql > /tmp/result${i} <<'SQL' &
begin;
set local statement_timeout = '15s';
do $$
begin
  perform nextval('arrivals');
  while (select last_value from arrivals) < ${starts.length} loop
    perform pg_sleep(0.005);
  end loop;
end;
$$;
${account}
select ${start};
commit;
SQL
pid${i}=$!`)
  return `
sql >/dev/null <<'SQL'
truncate karka_private.kili_daily_usage;
alter sequence arrivals restart with 1;
begin;
${account}
${Array.from({length:used}, (_, i) => `select ${call(8+i)};`).join('\n')}
commit;
SQL
${workers.join('\n')}
${workers.map((_, i) => `wait "$pid${i}"`).join('\n')}
actual=$(cat ${workers.map((_, i) => '/tmp/result' + i).join(' ')} | sort -n | xargs)
if [ "$actual" != "${expected}" ]; then
  echo "FAIL ${name}, expected [${expected}], got [$actual]" >&2
  exit 1
fi
echo 'PASS ${name}'`
}

const script = `
initdb -D /tmp/db --auth-local=trust --auth-host=reject --no-sync >/dev/null
pg_ctl -D /tmp/db -o "-k /tmp -c listen_addresses='' -c shared_buffers=16MB" -l /tmp/postgres.log -w start >/dev/null
trap 'pg_ctl -D /tmp/db -m immediate -w stop >/dev/null' EXIT
sql() { psql -X -w -h /tmp -d postgres -qAt -v ON_ERROR_STOP=1; }
sql >/dev/null <<'SQL'
${fullSuite}
SQL
echo 'PASS rollback suite'
sql >/dev/null <<'SQL'
${setup}
create sequence arrivals;
commit;
SQL
${race('mixed starts on an empty account', 0, [call(1), turn(1), call(2), turn(2), call(3), turn(3)], '-1 -1 -1 0 1 2')}
${race('one live request across workers', 0, Array(6).fill(call(1)), '-2 -2 -2 -2 -2 2')}
${race('one turn opened concurrently', 0, Array(6).fill(turn(1)), '2 2 2 2 2 2')}
${race('mixed starts for the last slot', 2, [turn(1), call(1), turn(2), call(2)], '-1 -1 -1 0')}
${race('one live request for the last slot', 2, Array(4).fill(call(1)), '-2 -2 -2 0')}
${race('same turn at the last slot', 2, Array(4).fill(turn(1)), '0 0 0 0')}
`
const result = spawnSync('docker', [
  'run', '--rm', '-i', '--pull=never', '--network', 'none', '--read-only',
  '--tmpfs', '/tmp:rw,nosuid,nodev,size=256m,mode=1777', '--user', 'postgres',
  '--entrypoint', 'sh', 'postgres:16-alpine', '-eu',
], { input: script, stdio: ['pipe', 'inherit', 'inherit'] })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
