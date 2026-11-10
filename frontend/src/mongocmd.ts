// Converts MongoDB / DocumentDB wire-protocol command documents — as written
// to the DocumentDB profiler and audit logs, MongoDB slow-query logs
// (attr.command), currentOp output and drivers' command monitoring — into
// mongosh statements that can be run or explained:
//
//   {"find":"discount","filter":{…},"$db":"discount","lsid":{…}}
//   → use discount
//     db.discount.find({ … });
//
// Input: one command, a JSON array of commands, or one per line (text before
// the first "{" on a line, e.g. a log timestamp, is ignored). Extended JSON
// ($oid, $date, $numberLong, $binary …) becomes shell syntax. No dependencies;
// the caller passes the long-line wrapper (jswrap.ts).

type Obj = Record<string, any>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** Session / transport fields that are not part of the query. */
const NOISE = new Set([
  '$db',
  'lsid',
  'txnNumber',
  'autocommit',
  'startTransaction',
  '$clusterTime',
  '$readPreference',
  'readConcern',
  'writeConcern',
  '$audit',
  '$client',
  'apiVersion',
  'apiStrict',
  'apiDeprecationErrors',
  '$configServerState',
  'shardVersion',
  'databaseVersion',
  'mayBypassWriteBlocking',
  'needsMerge',
  'fromMongos',
  'cursor',
  'batchSize',
  'singleBatch',
  'ordered',
  'bypassDocumentValidation',
  'let',
]);

// ---- value printing -----------------------------------------------------------------

const IDENT = /^[A-Za-z_$][\w$]*$/;
const quote = (s: string) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
const key = (k: string) => (IDENT.test(k) ? k : quote(k));

function uuidFromBase64(b64: string): string | null {
  try {
    const bin = atob(b64);
    if (bin.length !== 16) return null;
    const hex = [...bin].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  } catch {
    return null;
  }
}

/** Extended JSON wrapper → shell expression, or null if `o` is a plain object. */
function ejson(o: Obj): string | null {
  const keys = Object.keys(o);
  const only = (k: string) => keys.length === 1 && keys[0] === k;
  if (only('$oid')) return `ObjectId(${quote(String(o.$oid))})`;
  if (only('$date')) {
    const d = o.$date;
    if (typeof d === 'string') return `ISODate(${quote(d)})`;
    const ms = isObj(d) && d.$numberLong != null ? Number(d.$numberLong) : Number(d);
    return Number.isFinite(ms) ? `ISODate(${quote(new Date(ms).toISOString())})` : `ISODate(${quote(String(d))})`;
  }
  if (only('$numberLong')) {
    const n = Number(o.$numberLong);
    return Number.isSafeInteger(n) ? String(n) : `Long(${quote(String(o.$numberLong))})`;
  }
  if (only('$numberInt')) return String(Number(o.$numberInt));
  if (only('$numberDouble')) {
    const v = String(o.$numberDouble);
    return v === 'Infinity' || v === '-Infinity' || v === 'NaN' ? v : String(Number(v));
  }
  if (only('$numberDecimal')) return `Decimal128(${quote(String(o.$numberDecimal))})`;
  if (only('$minKey')) return 'MinKey()';
  if (only('$maxKey')) return 'MaxKey()';
  if (only('$undefined')) return 'undefined';
  if (only('$symbol')) return quote(String(o.$symbol));
  if (only('$timestamp') && isObj(o.$timestamp)) return `Timestamp({ t: ${o.$timestamp.t}, i: ${o.$timestamp.i} })`;
  if (only('$regularExpression') && isObj(o.$regularExpression)) {
    const { pattern, options } = o.$regularExpression;
    return `/${String(pattern).replace(/\//g, '\\/')}/${options ?? ''}`;
  }
  // canonical {"$binary":{"base64","subType"}} and legacy {"$binary":"…","$type":"04"}
  if (keys[0] === '$binary' && (keys.length === 1 || (keys.length === 2 && '$type' in o))) {
    const b64 = isObj(o.$binary) ? o.$binary.base64 : o.$binary;
    const sub = String((isObj(o.$binary) ? o.$binary.subType : o.$type) ?? '00').padStart(2, '0');
    if (sub === '04') {
      const u = uuidFromBase64(String(b64));
      if (u) return `UUID(${quote(u)})`;
    }
    return `Binary.createFromBase64(${quote(String(b64))}, ${parseInt(sub, 16)})`;
  }
  return null;
}

/** Shell source kept as-is (values parsed from a truncated log string). */
class Raw {
  readonly code: string;
  constructor(code: string) {
    this.code = code;
  }
}
/** Where a truncated log string was cut off. */
const CUT = Symbol('cut');
const CUT_KEY = '\u0000cut';
/**
 * Printed at the cut: an undefined name, so running the statement fails with a
 * ReferenceError before anything is sent instead of writing half a document.
 */
export const CUT_MARK = '__TRUNCATED__';

/** JavaScript (mongosh) source for a value, on one line. */
export function toShell(v: unknown): string {
  if (v === CUT) return CUT_MARK;
  if (v instanceof Raw) return v.code;
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  if (typeof v === 'string') return quote(v);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.length ? `[${v.map(toShell).join(', ')}]` : '[]';
  if (isObj(v)) {
    const e = ejson(v);
    if (e != null) return e;
    const entries = Object.entries(v);
    if (!entries.length) return '{}';
    return `{ ${entries.map(([k, x]) => (k === CUT_KEY ? CUT_MARK : `${key(k)}: ${toShell(x)}`)).join(', ')} }`;
  }
  return String(v);
}

// ---- commands -----------------------------------------------------------------------

const COLL_METHODS = new Set([
  'find', 'findOne', 'aggregate', 'insertOne', 'insertMany', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany',
  'drop', 'stats', 'explain', 'count', 'distinct', 'getName', 'getIndexes', 'watch', 'runCommand', 'getMongo',
  'getSiblingDB', 'getCollection', 'version', 'help', 'hello',
]); // prettier-ignore

function collRef(name: string): string {
  return IDENT.test(name) && !COLL_METHODS.has(name) ? `db.${name}` : `db.getCollection(${quote(name)})`;
}

/** Options object built from the listed command fields (renamed where mongosh differs). */
function options(cmd: Obj, fields: [from: string, to?: string][]): string {
  const parts: string[] = [];
  for (const [from, to] of fields) if (cmd[from] !== undefined) parts.push(`${key(to ?? from)}: ${toShell(cmd[from])}`);
  return parts.length ? `{ ${parts.join(', ')} }` : '';
}

const args = (...a: string[]) => {
  while (a.length && !a[a.length - 1]) a.pop();
  return a.map((x) => x || '{}').join(', ');
};

const isUpdateDoc = (u: unknown) => Array.isArray(u) || (isObj(u) && Object.keys(u).some((k) => k.startsWith('$')));

interface Converted {
  db?: string;
  code: string;
}

/** Converts one command document; unknown commands become db.runCommand(…). */
export function commandToShell(cmd: Obj): Converted {
  const name = Object.keys(cmd)[0] ?? '';
  const target = cmd[name];
  const db = typeof cmd.$db === 'string' ? cmd.$db : undefined;
  const coll = typeof target === 'string' ? collRef(target) : '';
  const out = (code: string): Converted => ({ db, code });

  switch (name.toLowerCase()) {
    case 'find': {
      let s = `${coll}.find(${args(cmd.filter ? toShell(cmd.filter) : '', cmd.projection ? toShell(cmd.projection) : '')})`;
      if (cmd.sort) s += `.sort(${toShell(cmd.sort)})`;
      if (cmd.skip) s += `.skip(${toShell(cmd.skip)})`;
      if (cmd.limit) s += `.limit(${toShell(cmd.limit)})`;
      if (cmd.hint) s += `.hint(${toShell(cmd.hint)})`;
      if (cmd.collation) s += `.collation(${toShell(cmd.collation)})`;
      if (cmd.maxTimeMS) s += `.maxTimeMS(${toShell(cmd.maxTimeMS)})`;
      if (cmd.allowDiskUse) s += `.allowDiskUse()`;
      if (cmd.comment != null) s += `.comment(${toShell(cmd.comment)})`;
      return out(s + ';');
    }
    case 'aggregate': {
      const opts = options(cmd, [['allowDiskUse'], ['hint'], ['collation'], ['maxTimeMS'], ['comment']]);
      const pipeline = toShell(cmd.pipeline ?? []);
      // aggregate: 1 → database-level pipeline ($currentOp, $listLocalSessions …)
      const on = typeof target === 'string' ? coll : 'db';
      return out(`${on}.aggregate(${args(pipeline, opts)});`);
    }
    case 'count': {
      const opts = options(cmd, [['limit'], ['skip'], ['hint'], ['collation'], ['maxTimeMS']]);
      return out(`${coll}.countDocuments(${args(cmd.query ? toShell(cmd.query) : '{}', opts)});`);
    }
    case 'distinct': {
      const opts = options(cmd, [['collation'], ['maxTimeMS']]);
      return out(`${coll}.distinct(${args(toShell(cmd.key), cmd.query ? toShell(cmd.query) : '', opts)});`);
    }
    case 'insert': {
      const docs: unknown[] = Array.isArray(cmd.documents) ? cmd.documents : [];
      return out(
        docs.length === 1 ? `${coll}.insertOne(${toShell(docs[0])});` : `${coll}.insertMany(${toShell(docs)});`,
      );
    }
    case 'update': {
      const ups: Obj[] = Array.isArray(cmd.updates) ? cmd.updates.filter(isObj) : [];
      const lines = ups.map((u) => {
        const opts = options(u, [['upsert'], ['arrayFilters'], ['hint'], ['collation']]);
        const method = !isUpdateDoc(u.u) ? 'replaceOne' : u.multi ? 'updateMany' : 'updateOne';
        return `${coll}.${method}(${args(toShell(u.q ?? {}), toShell(u.u ?? {}), opts)});`;
      });
      return out(lines.join('\n') || `db.runCommand(${toShell(clean(cmd))});`);
    }
    case 'delete': {
      const dels: Obj[] = Array.isArray(cmd.deletes) ? cmd.deletes.filter(isObj) : [];
      const lines = dels.map((d) => {
        const opts = options(d, [['hint'], ['collation']]);
        return `${coll}.${d.limit === 1 ? 'deleteOne' : 'deleteMany'}(${args(toShell(d.q ?? {}), opts)});`;
      });
      return out(lines.join('\n') || `db.runCommand(${toShell(clean(cmd))});`);
    }
    case 'findandmodify': {
      const opts = options(cmd, [
        ['sort'],
        ['fields', 'projection'],
        ['upsert'],
        ['arrayFilters'],
        ['hint'],
        ['collation'],
        ['maxTimeMS'],
      ]);
      const after = cmd.new
        ? opts
          ? opts.replace(/ }$/, ", returnDocument: 'after' }")
          : "{ returnDocument: 'after' }"
        : opts;
      const q = toShell(cmd.query ?? {});
      if (cmd.remove) return out(`${coll}.findOneAndDelete(${args(q, opts)});`);
      const method = isUpdateDoc(cmd.update) ? 'findOneAndUpdate' : 'findOneAndReplace';
      return out(`${coll}.${method}(${args(q, toShell(cmd.update ?? {}), after)});`);
    }
    case 'createindexes': {
      const idx: Obj[] = Array.isArray(cmd.indexes) ? cmd.indexes.filter(isObj) : [];
      return out(
        idx
          .map((i) => {
            const { key: k, v: _v, ns: _ns, ...rest } = i;
            return `${coll}.createIndex(${args(toShell(k ?? {}), Object.keys(rest).length ? toShell(rest) : '')});`;
          })
          .join('\n'),
      );
    }
    case 'getmore':
      return out(`// getMore — 앞선 커서(${toShell(cmd.getMore)})의 다음 배치 요청 (${toShell(cmd.collection)})`);
    case 'explain':
      if (isObj(target)) {
        const inner = commandToShell({ ...target, $db: target.$db ?? db });
        const verb = toShell(cmd.verbosity ?? 'executionStats');
        return {
          db: inner.db,
          code: inner.code.replace(/^(db(?:\.\w+|\.getCollection\([^)]*\)))\./, `$1.explain(${verb}).`),
        };
      }
  }
  return out(`db.runCommand(${toShell(clean(cmd))});`);
}

function clean(cmd: Obj): Obj {
  const o: Obj = {};
  for (const [k, v] of Object.entries(cmd)) if (!NOISE.has(k)) o[k] = v;
  return o;
}

// ---- truncated log strings ------------------------------------------------------------

/**
 * Parses the string MongoDB / DocumentDB keep for oversized commands
 * ({"$truncated": "{\"update\":…, \"lsid\":{\"id\":BinData(4, '…')} … \"m..."}):
 * shell-style JSON (quoted or bare keys, ObjectId(…), NumberLong(…), BinData(…) …)
 * that may end in the middle of anything. Containers left open are closed and
 * the cut is marked with CUT so the result is visibly incomplete.
 */
export function parseTruncated(src: string): { cmd: Obj; cut: boolean } | null {
  let s = src.trim();
  let cut = false;
  if (/\.\.\.\s*$/.test(s)) {
    s = s.replace(/\.\.\.\s*$/, '');
    cut = true;
  }
  let i = 0;
  const eof = () => i >= s.length;
  const ws = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };
  const markCut = () => {
    cut = true;
    return CUT;
  };

  const str = (): { v: string; done: boolean } => {
    const q = s[i++];
    let v = '';
    while (i < s.length) {
      const c = s[i++];
      if (c === q) return { v, done: true };
      if (c === '\\') {
        if (i >= s.length) break;
        const e = s[i++];
        if (e === 'u' && /^[0-9a-fA-F]{4}$/.test(s.slice(i, i + 4))) {
          v += String.fromCharCode(parseInt(s.slice(i, i + 4), 16));
          i += 4;
        } else v += ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' } as Record<string, string>)[e] ?? e;
      } else v += c;
    }
    cut = true;
    return { v, done: false };
  };

  const value = (): unknown => {
    ws();
    if (eof()) return markCut();
    const c = s[i];
    if (c === '{') return object();
    if (c === '[') return array();
    if (c === '"' || c === "'") {
      const r = str();
      return r.done ? r.v : new Raw(`${quote(r.v)} + ${CUT_MARK}`);
    }
    if (c === '/') {
      const m = /^\/((?:\\.|[^/\\\n])*)\/([a-z]*)/.exec(s.slice(i));
      if (m) {
        i += m[0].length;
        return new Raw(m[0]);
      }
    }
    const num = /^-?(?:\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/.exec(s.slice(i));
    if (num) {
      i += num[0].length;
      return Number(num[0]);
    }
    const id = /^(?:new\s+)?[A-Za-z_$][\w$.]*/.exec(s.slice(i));
    if (!id) {
      i++; // unknown character: skip it
      return value();
    }
    i += id[0].length;
    const name = id[0].replace(/^new\s+/, '');
    ws();
    if (s[i] !== '(') {
      if (name === 'true') return true;
      if (name === 'false') return false;
      if (name === 'null') return null;
      if (name === 'undefined') return undefined;
      // "Timestamp 1606…|1" (older toString format)
      const ts = name === 'Timestamp' && /^(\d+)\|(\d+)/.exec(s.slice(i));
      if (ts) {
        i += ts[0].length;
        return new Raw(`Timestamp({ t: ${ts[1]}, i: ${ts[2]} })`);
      }
      return eof() ? new Raw(`${name} ${CUT_MARK}`) : new Raw(name);
    }
    i++; // (
    const args: unknown[] = [];
    let closed = false;
    for (;;) {
      ws();
      if (eof()) break;
      if (s[i] === ')') {
        i++;
        closed = true;
        break;
      }
      if (s[i] === ',') {
        i++;
        continue;
      }
      // BinData(0, 0a1b…) — bare hex payload
      const hex = name === 'BinData' && args.length === 1 && /^[0-9a-fA-F]+(?=\s*\))/.exec(s.slice(i));
      if (hex) {
        i += hex[0].length;
        args.push(btoa(hex[0].match(/../g)?.map((h) => String.fromCharCode(parseInt(h, 16))).join('') ?? ''));
        continue;
      }
      args.push(value());
    }
    if (!closed) {
      cut = true;
      const shown = args.filter((a) => a !== CUT).map(toShell);
      if (!shown.some((x) => x.includes(CUT_MARK))) shown.push(CUT_MARK);
      return new Raw(`${name}(${shown.join(', ')})`);
    }
    return call(name, args);
  };

  const object = (): Obj => {
    i++; // {
    const o: Obj = {};
    for (;;) {
      ws();
      if (eof()) {
        o[CUT_KEY] = markCut();
        return o;
      }
      if (s[i] === '}') {
        i++;
        return o;
      }
      if (s[i] === ',') {
        i++;
        continue;
      }
      let k: string;
      if (s[i] === '"' || s[i] === "'") {
        const r = str();
        if (!r.done) {
          o[CUT_KEY] = CUT;
          return o;
        }
        k = r.v;
      } else {
        const m = /^[^\s:,{}[\]]+/.exec(s.slice(i));
        if (!m) {
          i++;
          continue;
        }
        k = m[0];
        i += k.length;
        if (eof()) {
          o[CUT_KEY] = markCut();
          return o;
        }
      }
      ws();
      if (s[i] === ':') i++;
      const v = value();
      o[k] = v;
      if (v === CUT) return o;
      if (cut && eof()) return o;
    }
  };

  const array = (): unknown[] => {
    i++; // [
    const a: unknown[] = [];
    for (;;) {
      ws();
      if (eof()) {
        a.push(markCut());
        return a;
      }
      if (s[i] === ']') {
        i++;
        return a;
      }
      if (s[i] === ',') {
        i++;
        continue;
      }
      const v = value();
      a.push(v);
      if (v === CUT || (cut && eof())) return a;
    }
  };

  ws();
  if (s[i] !== '{') return null;
  const cmd = object();
  return Object.keys(cmd).length ? { cmd, cut } : null;
}

/** Shell constructor in a log string → a value toShell prints. */
function call(name: string, a: unknown[]): unknown {
  const str0 = a[0] == null ? '' : String(a[0]);
  switch (name) {
    case 'NumberLong': {
      const n = Number(str0);
      return Number.isSafeInteger(n) ? n : new Raw(`Long(${quote(str0)})`);
    }
    case 'NumberInt':
    case 'Int32':
      return Number(str0);
    case 'NumberDecimal':
    case 'Decimal128':
      return new Raw(`Decimal128(${quote(str0)})`);
    case 'ObjectId':
    case 'ObjectID':
      return new Raw(`ObjectId(${quote(str0)})`);
    case 'ISODate':
    case 'Date':
      return new Raw(
        typeof a[0] === 'number' ? `ISODate(${quote(new Date(a[0]).toISOString())})` : `ISODate(${quote(str0)})`,
      );
    case 'UUID':
      return new Raw(`UUID(${quote(str0)})`);
    case 'BinData': {
      const sub = Number(a[0] ?? 0);
      const b64 = String(a[1] ?? '');
      const u = sub === 4 ? uuidFromBase64(b64) : null;
      return new Raw(u ? `UUID(${quote(u)})` : `Binary.createFromBase64(${quote(b64)}, ${sub})`);
    }
    case 'Timestamp':
      return new Raw(`Timestamp({ t: ${Number(a[0] ?? 0)}, i: ${Number(a[1] ?? 0)} })`);
  }
  return new Raw(`${name}(${a.map(toShell).join(', ')})`);
}

// ---- log entries ------------------------------------------------------------------------

/** Unwraps profiler / slow-log entries; returns the command and a short note. */
function unwrap(o: Obj): { cmd: Obj; note: string } | null {
  // Commands too large for the log/profiler are kept as a cut-off string: { $truncated: "{ … }" }
  for (const [holder, parent] of [
    [o, o],
    [o.command, o],
    [isObj(o.attr) ? o.attr.command : undefined, o.attr],
  ] as [unknown, Obj][]) {
    if (isObj(holder) && typeof holder.$truncated === 'string') {
      const t = parseTruncated(holder.$truncated);
      if (!t) return null;
      const cmd = withDb(t.cmd, parent.ns);
      const warn = t.cut
        ? `⚠ 로그에서 잘린 명령($truncated)입니다. 잘린 자리는 ${CUT_MARK}로 표시했고, 그대로 실행하면 오류가 나도록 했습니다. 뒤쪽 내용(옵션 포함)은 알 수 없습니다.`
        : '로그에서 문자열로 기록된 명령($truncated)을 복원했습니다.';
      const n = parent === o && holder === o ? '' : note(parent);
      return { cmd, note: n ? `${n}\n// ${warn}` : warn };
    }
  }
  // MongoDB 4.4+ structured log: { t, s, c, msg: "Slow query", attr: { ns, command, durationMillis … } }
  if (isObj(o.attr) && isObj(o.attr.command)) return { cmd: withDb(o.attr.command, o.attr.ns), note: note(o.attr) };
  // DocumentDB profiler / MongoDB system.profile / currentOp: { op, ns, command, millis … }
  if (isObj(o.command)) return { cmd: withDb(o.command, o.ns), note: note(o) };
  if (isObj(o.originatingCommand) && !Object.keys(o).some((k) => /^(find|aggregate)$/.test(k)))
    return { cmd: withDb(o.originatingCommand, o.ns), note: note(o) };
  // a bare command
  const first = Object.keys(o)[0];
  if (first && !first.startsWith('$')) return { cmd: o, note: '' };
  return null;
}

function withDb(cmd: Obj, ns: unknown): Obj {
  if (cmd.$db || typeof ns !== 'string' || !ns.includes('.')) return cmd;
  return { ...cmd, $db: ns.slice(0, ns.indexOf('.')) };
}

function note(o: Obj): string {
  const parts: string[] = [];
  const ms = o.millis ?? o.durationMillis ?? o.microsecs_running;
  if (ms != null)
    parts.push(o.microsecs_running != null && o.millis == null ? `${Math.round(ms / 1000)} ms` : `${ms} ms`);
  if (o.planSummary) parts.push(String(o.planSummary));
  const n = (k: string) => (o[k] != null ? Number(isObj(o[k]) ? (o[k].$numberLong ?? o[k].$numberInt) : o[k]) : null);
  const docs = n('docsExamined');
  const keys = n('keysExamined');
  const ret = n('nreturned') ?? n('nReturned');
  if (keys != null) parts.push(`키 ${keys}`);
  if (docs != null) parts.push(`문서 ${docs} 검사`);
  if (ret != null) parts.push(`${ret}건 반환`);
  if (o.user) parts.push(String(o.user));
  return parts.join(' · ');
}

export interface ConvertResult {
  text: string;
  converted: number;
  skipped: number;
}

/** Converts every command found in the text. */
export function convertCommands(text: string, wrap: (code: string) => string = (c) => c): ConvertResult {
  const values: unknown[] = [];
  let skipped = 0;
  const trimmed = text.trim();
  let whole: unknown;
  try {
    whole = JSON.parse(trimmed);
  } catch {
    whole = undefined;
  }
  if (whole !== undefined) values.push(...(Array.isArray(whole) ? whole : [whole]));
  else
    for (const line of text.split('\n')) {
      const i = line.indexOf('{');
      if (i < 0) {
        if (line.trim()) skipped++;
        continue;
      }
      try {
        values.push(JSON.parse(line.slice(i).trim()));
      } catch {
        skipped++;
      }
    }

  const out: string[] = [];
  let curDb: string | undefined;
  let converted = 0;
  for (const v of values) {
    const u = isObj(v) ? unwrap(v) : null;
    if (!u) {
      skipped++;
      continue;
    }
    const c = commandToShell(u.cmd);
    if (c.db && c.db !== curDb) {
      if (out.length) out.push('');
      out.push(`use ${c.db}`);
      curDb = c.db;
    }
    if (u.note) out.push(`// ${u.note}`);
    out.push(c.code);
    converted++;
  }
  return { text: wrap(out.join('\n')) + (out.length ? '\n' : ''), converted, skipped };
}
