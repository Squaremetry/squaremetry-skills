import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = join(ROOT, 'skills');

function parseFrontmatter(md, file) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(md);
  assert.ok(m, `${file}: missing YAML frontmatter`);
  const raw = m[1];
  const fields = {};
  for (const line of raw.split('\n')) {
    if (!line.trim() || line.startsWith('  ')) continue;
    const idx = line.indexOf(':');
    assert.ok(idx > 0, `${file}: invalid frontmatter line "${line}"`);
    fields[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return fields;
}

function walkFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function checkRelativeLinks(md, filePath) {
  const base = dirname(filePath);
  const re = /\[[^\]]+\]\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(md)) !== null) {
    const href = m[1].split('#')[0];
    if (!href || /^https?:\/\//.test(href) || href.startsWith('mailto:')) continue;
    const target = resolve(base, href);
    assert.ok(existsSync(target), `${filePath}: broken relative link -> ${href}`);
  }
}

function validateSqmFile(filePath) {
  const doc = JSON.parse(readFileSync(filePath, 'utf8'));
  assert.equal(doc.format, 'squaremetry-plan', `${filePath}: format must be squaremetry-plan`);
  assert.equal(doc.version, 1, `${filePath}: version must be 1`);
  assert.equal(doc.project?.schemaVersion, 1, `${filePath}: project.schemaVersion must be 1`);
  assert.ok(Array.isArray(doc.project.floors) && doc.project.floors.length > 0, `${filePath}: floors must be non-empty`);

  for (const floor of doc.project.floors) {
    assert.ok(Number.isInteger(floor.level), `${filePath}: floor.level must be integer`);
    assert.ok(Number.isInteger(floor.elevation), `${filePath}: floor.elevation must be integer`);
    assert.ok(Number.isInteger(floor.defaultHeight) && floor.defaultHeight > 0, `${filePath}: defaultHeight must be positive integer`);
    const wallsById = new Map();
    for (const w of floor.walls) {
      for (const n of [w.a.x, w.a.y, w.b.x, w.b.y, w.thickness]) {
        assert.ok(Number.isInteger(n), `${filePath}: wall ${w.id} coordinates/thickness must be integer 0.1mm units`);
      }
      const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
      assert.ok(len > w.thickness, `${filePath}: wall ${w.id} length must exceed thickness`);
      wallsById.set(w.id, { ...w, len });
    }
    for (const [roomKey, room] of Object.entries(floor.rooms)) {
      assert.ok(roomKey.startsWith('f:'), `${filePath}: room key ${roomKey} must start with f:`);
      const ids = roomKey.slice(2).split('+');
      assert.deepEqual(ids, [...ids].sort(), `${filePath}: room key ${roomKey} wall IDs must be sorted`);
      for (const id of ids) assert.ok(wallsById.has(id), `${filePath}: room ${roomKey} references unknown wall ${id}`);
      assert.ok(typeof room.name === 'string' && room.name.trim().length > 0, `${filePath}: room ${roomKey} must have name`);
      if (room.highest !== undefined) assert.ok(Number.isInteger(room.highest), `${filePath}: room.highest must be integer`);
    }
    for (const op of floor.openings) {
      const w = wallsById.get(op.wallId);
      assert.ok(w, `${filePath}: opening ${op.id} references unknown wall ${op.wallId}`);
      assert.ok(Number.isInteger(op.at) && Number.isInteger(op.width), `${filePath}: opening ${op.id} at/width must be integer`);
      assert.ok(op.at - op.width / 2 >= w.thickness / 2, `${filePath}: opening ${op.id} clips wall start`);
      assert.ok(op.at + op.width / 2 <= w.len - w.thickness / 2, `${filePath}: opening ${op.id} clips wall end`);
    }
  }
  if (doc.derived) {
    assert.equal(typeof doc.derived.ruleSet?.id, 'string', `${filePath}: derived.ruleSet.id required`);
    assert.equal(typeof doc.derived.ruleSet?.version, 'string', `${filePath}: derived.ruleSet.version required`);
    assert.ok(Number.isInteger(doc.derived.main?.area) && doc.derived.main.area > 0, `${filePath}: derived.main.area must be positive integer`);
    assert.equal(doc.derived.totals?.[doc.derived.main.key], doc.derived.main.area, `${filePath}: derived.totals[main.key] must equal derived.main.area`);
    if (filePath.endsWith('one-room.sqm')) assert.equal(doc.derived.main.area, 2000000000, 'one-room.sqm GOW must equal 20.00 m2');
    if (filePath.endsWith('two-room-home.sqm')) assert.equal(doc.derived.main.area, 3550000000, 'two-room-home.sqm GOW must equal 35.50 m2 (incl. 100mm nonbearing partition)');
  }
}

// 1. Validate all skills
const skillDirs = readdirSync(SKILLS_DIR).filter(d => statSync(join(SKILLS_DIR, d)).isDirectory()).sort();
assert.deepEqual(skillDirs, ['squaremetry-api', 'squaremetry-floorplan', 'squaremetry-norms'], 'expected 3 official skills');

for (const dir of skillDirs) {
  const skillMdPath = join(SKILLS_DIR, dir, 'SKILL.md');
  assert.ok(existsSync(skillMdPath), `missing ${skillMdPath}`);
  const md = readFileSync(skillMdPath, 'utf8');
  const fm = parseFrontmatter(md, skillMdPath);
  assert.equal(fm.name, dir, `${skillMdPath}: frontmatter name must match folder "${dir}"`);
  assert.match(fm.name, /^[a-z0-9-]{1,64}$/, `${skillMdPath}: invalid name format`);
  assert.ok(fm.description && fm.description.length >= 40 && fm.description.length <= 1024, `${skillMdPath}: invalid description length`);
  assert.equal(fm.license, 'MIT', `${skillMdPath}: license must be MIT`);
}

// 2. Validate relative links & hygiene across all markdown files
const allFiles = [join(ROOT, 'README.md'), ...walkFiles(SKILLS_DIR)];
for (const file of allFiles) {
  if (file.endsWith('.md')) {
    const text = readFileSync(file, 'utf8');
    checkRelativeLinks(text, file);
    assert.ok(!/[—–]/.test(text), `${file}: contains forbidden em/en-dash`);
    assert.ok(!/sqm_[A-Za-z0-9]{16,}/.test(text), `${file}: contains real-looking API key`);
  }
  if (file.endsWith('.sqm')) {
    validateSqmFile(file);
  }
}

// 3. Verify TypeScript & Python clients (unwrapProject + webhook HMAC verification, incl. non-ASCII & malformed timestamps)
const tsClient = await import(new URL('../skills/squaremetry-api/references/snippets/client.ts', import.meta.url));
const oneRoom = JSON.parse(readFileSync(join(SKILLS_DIR, 'squaremetry-floorplan/assets/one-room.sqm'), 'utf8'));
assert.equal(tsClient.unwrapProject(oneRoom).id, 'example-one-room', 'TS unwrapProject must unwrap .sqm wrapper');
assert.equal(tsClient.unwrapProject(oneRoom.project).id, 'example-one-room', 'TS unwrapProject must pass through inner project');

const secret = 'whsec_test_secret_123';
const rawBody = '{"id":"11111111-1111-4111-8111-111111111111","type":"ping","data":{"message":"ok"}}';
const ts = 1797400000;
const mac = createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
const header = `t=${ts},v1=${mac}`;
const nonAsciiHeader = `t=${ts},v1=${'é'.repeat(64)}`;
const badTsHeader = `t=+${ts},v1=${mac}`;

assert.equal(tsClient.verifyWebhookSignature(rawBody, header, secret, ts + 10), true, 'TS valid HMAC must pass');
assert.equal(tsClient.verifyWebhookSignature(`${rawBody} `, header, secret, ts + 10), false, 'TS tampered body must fail');
assert.equal(tsClient.verifyWebhookSignature(rawBody, header, secret, ts + 301), false, 'TS expired timestamp must fail');
assert.equal(tsClient.verifyWebhookSignature(rawBody, nonAsciiHeader, secret, ts + 10), false, 'TS non-ASCII sig must fail');
assert.equal(tsClient.verifyWebhookSignature(rawBody, badTsHeader, secret, ts + 10), false, 'TS non-digit timestamp must fail');

const pySnippet = join(ROOT, 'skills/squaremetry-api/references/snippets/client.py');
const pyCheck = `
import importlib.util, json
spec = importlib.util.spec_from_file_location("sqm_client", ${JSON.stringify(pySnippet)})
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
sqm = json.loads(${JSON.stringify(JSON.stringify(oneRoom))})
assert mod.unwrap_project(sqm)["id"] == "example-one-room"
assert mod.unwrap_project(sqm["project"])["id"] == "example-one-room"
assert mod.verify_webhook_signature(${JSON.stringify(rawBody)}, ${JSON.stringify(header)}, ${JSON.stringify(secret)}, ${ts + 10}) is True
assert mod.verify_webhook_signature(${JSON.stringify(rawBody + ' ')}, ${JSON.stringify(header)}, ${JSON.stringify(secret)}, ${ts + 10}) is False
assert mod.verify_webhook_signature(${JSON.stringify(rawBody)}, ${JSON.stringify(header)}, ${JSON.stringify(secret)}, ${ts + 301}) is False
assert mod.verify_webhook_signature(${JSON.stringify(rawBody)}, ${JSON.stringify(nonAsciiHeader)}, ${JSON.stringify(secret)}, ${ts + 10}) is False
assert mod.verify_webhook_signature(${JSON.stringify(rawBody)}, ${JSON.stringify(badTsHeader)}, ${JSON.stringify(secret)}, ${ts + 10}) is False
print("python ok")
`;
const pyOut = execFileSync('python3', ['-B', '-c', pyCheck], { encoding: 'utf8' }).trim();
assert.equal(pyOut, 'python ok');

console.log(`PASS: ${skillDirs.length} skills, 2 .sqm assets, relative links, TS & Python HMAC clients validated.`);
