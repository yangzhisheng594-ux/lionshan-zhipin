// 内存版 wx-server-sdk 桩：只实现云函数实际用到的 API，用于本地逻辑验证。
// 不是云端模拟器，不校验权限与索引，只验证函数逻辑与字段契约。

let CONTEXT = { OPENID: 'student-1' };
let DB = null;

function matchValue(doc, cond) {
  for (const k in cond) {
    const expect = cond[k];
    const actual = doc[k];
    if (expect && typeof expect === 'object' && expect.__op) {
      if (expect.__op === 'neq' && !(actual !== expect.v)) return false;
      if (expect.__op === 'gte' && !(new Date(actual) >= new Date(expect.v))) return false;
      if (expect.__op === 'lte' && !(new Date(actual) <= new Date(expect.v))) return false;
      if (expect.__op === 'eq' && !(actual === expect.v)) return false;
    } else if (expect && expect.__regexp) {
      if (!new RegExp(expect.__regexp, expect.__flags || '').test(String(actual || ''))) return false;
    } else if (actual !== expect) {
      return false;
    }
  }
  return true;
}

function aggValue(row, arg) {
  if (typeof arg === 'string' && arg[0] === '$') {
    const parts = arg.slice(1).split('.').filter(Boolean);
    return parts.reduce((o, k) => (o == null ? o : o[k]), row);
  }
  return arg;
}

class Doc {
  constructor(coll, id) { this.coll = coll; this.id = id; }
  async get() {
    const d = this.coll.rows.find((r) => r._id === this.id);
    if (!d) throw new Error('document not found');
    return { data: JSON.parse(JSON.stringify(d)) };
  }
  async update({ data }) {
    const d = this.coll.rows.find((r) => r._id === this.id);
    if (!d) throw new Error('document not found');
    applyPatch(d, data);
    return { stats: { updated: 1 } };
  }
  async set({ data }) {
    const i = this.coll.rows.findIndex((r) => r._id === this.id);
    const doc = Object.assign({}, data, { _id: this.id });
    if (i >= 0) this.coll.rows[i] = doc; else this.coll.rows.push(doc);
    return { stats: { created: 1 } };
  }
}

function applyPatch(doc, data) {
  for (const k in data) {
    const v = data[k];
    if (v && typeof v === 'object' && v.__op === 'inc') doc[k] = (doc[k] || 0) + v.v;
    else doc[k] = v;
  }
}

class Query {
  constructor(coll, cond) { this.coll = coll; this.cond = cond || {}; this._skip = 0; this._limit = 100; this._order = null; }
  where(cond) { this.cond = Object.assign({}, this.cond, cond); return this; }
  orderBy(field, dir) { this._order = { field, dir }; return this; }
  skip(n) { this._skip = n; return this; }
  limit(n) { this._limit = n; return this; }
  _rows() {
    let rows = this.coll.rows.filter((r) => matchValue(r, this.cond));
    if (this._order) {
      const { field, dir } = this._order;
      rows = rows.slice().sort((a, b) => {
        const av = a[field], bv = b[field];
        if (av === bv) return 0;
        const r = av > bv ? 1 : -1;
        return dir === 'desc' ? -r : r;
      });
    }
    return rows.slice(this._skip, this._skip + this._limit);
  }
  async get() { return { data: JSON.parse(JSON.stringify(this._rows())) }; }
  async count() { return { total: this.coll.rows.filter((r) => matchValue(r, this.cond)).length }; }
  async update({ data }) {
    const rows = this.coll.rows.filter((r) => matchValue(r, this.cond));
    rows.forEach((r) => applyPatch(r, data));
    return { stats: { updated: rows.length } };
  }
}

class Aggregate {
  constructor(coll) { this.coll = coll; this._match = {}; this._group = null; this._sort = null; this._limit = 100; }
  match(cond) { this._match = cond || {}; return this; }
  group(spec) { this._group = spec; return this; }
  sort(spec) { this._sort = spec; return this; }
  limit(n) { this._limit = n; return this; }
  async end() {
    let rows = this.coll.rows.filter((r) => matchValue(r, this._match));
    if (!this._group) return { list: rows.slice(0, this._limit) };
    const keyOf = (row) => {
      const idSpec = this._group._id;
      if (idSpec === null) return '__all__';
      if (typeof idSpec === 'string' && idSpec[0] === '$') return aggValue(row, idSpec);
      return idSpec;
    };
    const map = new Map();
    rows.forEach((row) => {
      const k = keyOf(row);
      if (!map.has(k)) {
        const base = { _id: this._group._id === null ? null : k };
        for (const f in this._group) {
          if (f === '_id') continue;
          base[f] = 0;
        }
        map.set(k, base);
      }
      const target = map.get(k);
      for (const f in this._group) {
        if (f === '_id') continue;
        const spec = this._group[f];
        if (spec && spec.__agg === 'sum') target[f] += Number(aggValue(row, spec.arg) || 0);
      }
    });
    let list = Array.from(map.values());
    if (this._sort) {
      const f = Object.keys(this._sort)[0];
      const dir = this._sort[f];
      list.sort((a, b) => (dir < 0 ? b[f] - a[f] : a[f] - b[f]));
    }
    return { list: list.slice(0, this._limit) };
  }
}

class Collection {
  constructor(name) { this.name = name; this.rows = []; }
  where(cond) { return new Query(this, cond); }
  doc(id) { return new Doc(this, id); }
  aggregate() { return new Aggregate(this); }
  async add({ data }) {
    const _id = data._id || 'id_' + Math.random().toString(36).slice(2, 10);
    const doc = Object.assign({}, data, { _id });
    this.rows.push(doc);
    return { _id };
  }
  async get() { return { data: JSON.parse(JSON.stringify(this.rows)) }; }
  async count() { return { total: this.rows.length }; }
}

function makeCommand() {
  const inc = (v) => ({ __op: 'inc', v });
  const neq = (v) => ({ __op: 'neq', v });
  const gte = (v) => ({ __op: 'gte', v });
  const lte = (v) => ({ __op: 'lte', v });
  const eq = (v) => ({ __op: 'eq', v });
  const aggregate = { sum: (arg) => ({ __agg: 'sum', arg }) };
  return { inc, neq, gte, lte, eq, aggregate };
}

const database = () => {
  const cache = {};
  return {
    collection(name) {
      if (!cache[name]) {
        const existing = DB.collections && DB.collections[name];
        const c = new Collection(name);
        if (existing) c.rows = existing;
        cache[name] = c;
        if (DB.collections) DB.collections[name] = c.rows;
      }
      return cache[name];
    },
    command: makeCommand(),
    RegExp({ regexp, options }) { return { __regexp: regexp, __flags: options }; },
    serverDate() { return new Date(); }
  };
};

module.exports = {
  DYNAMIC_CURRENT_ENV: 'stub-env',
  init() {},
  database,
  getWXContext() { return CONTEXT; },
  // 测试专用
  __setContext(openid) { CONTEXT = { OPENID: openid }; },
  __useDatabase(store) { DB = store; }
};
