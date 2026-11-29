/* Учебный SQL для уроков о базах данных (8 класс): работает прямо в браузере, без сервера.
   SQL.run(query, db) → {cols, rows} для SELECT или {changed} для INSERT / UPDATE / DELETE / CREATE TABLE.
   db = { таблица: { cols: ['id', 'name'], rows: [[1, 'Айбек'], …] } } — изменяется на месте.
   Поддерживается: SELECT [DISTINCT] столбцы | * | COUNT/SUM/AVG/MIN/MAX [AS имя] FROM t [WHERE] [GROUP BY] [ORDER BY … ASC|DESC] [LIMIT n];
   WHERE: = != <> < > <= >=, AND, OR, NOT, скобки, LIKE (% и _), BETWEEN, IN (…), IS [NOT] NULL; арифметика + - * /. */
const SQL = (function () {
  'use strict';
  class SqlError extends Error {}
  const err = m => new SqlError(m);
  const KW = new Set(['JOIN', 'INNER', 'LEFT', 'ON', 'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'ORDER', 'BY', 'ASC', 'DESC', 'LIMIT', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
    'CREATE', 'TABLE', 'LIKE', 'BETWEEN', 'IN', 'IS', 'NULL', 'AS', 'DISTINCT', 'GROUP', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'TRUE', 'FALSE']);

  function tokenize(q) {
    const out = [];
    let i = 0;
    while (i < q.length) {
      const c = q[i];
      if (/\s/.test(c)) { i++; continue; }
      if (q.startsWith('--', i)) { while (i < q.length && q[i] !== '\n') i++; continue; }
      if (c === "'" || c === '"') {
        let j = i + 1, v = '';
        while (j < q.length && !(q[j] === c && q[j + 1] !== c)) { if (q[j] === c) j++; v += q[j++]; }
        if (j >= q.length) throw err('строка не закрыта — не хватает кавычки ' + c);
        out.push({ t: 'str', v }); i = j + 1; continue;
      }
      const num = /^\d+(\.\d+)?/.exec(q.slice(i));
      if (num) { out.push({ t: 'num', v: +num[0] }); i += num[0].length; continue; }
      const id = /^[\p{L}_][\p{L}\p{N}_]*(\.[\p{L}_][\p{L}\p{N}_]*)?/u.exec(q.slice(i));
      if (id) {
        const up = id[0].toUpperCase();
        out.push(KW.has(up) ? { t: 'kw', v: up } : { t: 'id', v: id[0] });
        i += id[0].length; continue;
      }
      const op = ['<=', '>=', '!=', '<>'].find(o => q.startsWith(o, i)) || ('=<>(),*+-/;'.includes(c) ? c : null);
      if (!op) throw err('непонятный символ «' + c + '»');
      out.push({ t: 'op', v: op }); i += op.length;
    }
    return out;
  }

  function parse(q) {
    const T = tokenize(q);
    let p = 0;
    const peek = () => T[p] || { t: 'eof' };
    const next = () => T[p++] || { t: 'eof' };
    const isKw = v => peek().t === 'kw' && peek().v === v;
    const isOp = v => peek().t === 'op' && peek().v === v;
    const kw = (v, msg) => { if (!isKw(v)) throw err(msg || 'ожидалось ' + v); return next(); };
    const op = (v, msg) => { if (!isOp(v)) throw err(msg || 'ожидалось «' + v + '»'); return next(); };
    const ident = what => { const t = next(); if (t.t !== 'id') throw err('ожидалось имя ' + what + (t.v !== undefined ? ', а написано «' + t.v + '»' : '')); return t.v; };

    // ---- выражения
    function expr() { return or(); }
    function or() { let a = and(); while (isKw('OR')) { next(); a = { k: 'or', a, b: and() }; } return a; }
    function and() { let a = not(); while (isKw('AND')) { next(); a = { k: 'and', a, b: not() }; } return a; }
    function not() { if (isKw('NOT')) { next(); return { k: 'not', e: not() }; } return cmp(); }
    function cmp() {
      const a = add();
      const t = peek();
      if (t.t === 'op' && ['=', '!=', '<>', '<', '>', '<=', '>='].includes(t.v)) { next(); return { k: 'cmp', op: t.v === '<>' ? '!=' : t.v, a, b: add() }; }
      let neg = false;
      if (isKw('NOT')) { next(); neg = true; }
      if (isKw('LIKE')) { next(); return { k: 'like', a, b: add(), neg }; }
      if (isKw('BETWEEN')) { next(); const lo = add(); kw('AND', 'в BETWEEN нужно AND: BETWEEN 10 AND 20'); return { k: 'between', a, lo, hi: add(), neg }; }
      if (isKw('IN')) {
        next(); op('(', 'после IN нужен список в скобках: IN (1, 2, 3)');
        const list = [add()];
        while (isOp(',')) { next(); list.push(add()); }
        op(')');
        return { k: 'in', a, list, neg };
      }
      if (neg) throw err('после NOT ожидалось LIKE, BETWEEN или IN');
      if (isKw('IS')) { next(); let n = false; if (isKw('NOT')) { next(); n = true; } kw('NULL', 'после IS пишут NULL'); return { k: 'isnull', a, neg: n }; }
      return a;
    }
    function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = next().v; a = { k: 'bin', op: o, a, b: mul() }; } return a; }
    function mul() { let a = unary(); while (isOp('*') || isOp('/')) { const o = next().v; a = { k: 'bin', op: o, a, b: unary() }; } return a; }
    function unary() { if (isOp('-')) { next(); return { k: 'bin', op: '-', a: { k: 'lit', v: 0 }, b: unary() }; } return atom(); }
    function atom() {
      const t = next();
      if (t.t === 'num' || t.t === 'str') return { k: 'lit', v: t.v };
      if (t.t === 'kw' && t.v === 'NULL') return { k: 'lit', v: null };
      if (t.t === 'kw' && (t.v === 'TRUE' || t.v === 'FALSE')) return { k: 'lit', v: t.v === 'TRUE' ? 1 : 0 };
      if (t.t === 'kw' && ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'].includes(t.v)) {
        op('(', t.v + ' пишут со скобками: ' + t.v + '(столбец)');
        let e;
        if (isOp('*')) { if (t.v !== 'COUNT') throw err('звёздочку можно только в COUNT(*)'); next(); e = null; } else e = expr();
        op(')');
        return { k: 'agg', fn: t.v, e };
      }
      if (t.t === 'id') return { k: 'col', name: t.v };
      if (t.t === 'op' && t.v === '(') { const e = expr(); op(')', 'не хватает закрывающей скобки'); return e; }
      throw err('неожиданное «' + (t.v === undefined ? 'конец запроса' : t.v) + '»');
    }

    function select() {
      next();
      let distinct = false;
      if (isKw('DISTINCT')) { next(); distinct = true; }
      const cols = [];
      if (isOp('*')) { next(); cols.push({ star: true }); }
      else do {
        if (cols.length) next();
        const e = expr();
        let as = null;
        if (isKw('AS')) { next(); as = ident('столбца после AS'); }
        cols.push({ e, as });
      } while (isOp(','));
      kw('FROM', 'после списка столбцов нужно FROM таблица');
      const table = ident('таблицы после FROM');
      // JOIN другая ON условие (можно несколько)
      const joins = [];
      while (isKw('JOIN') || isKw('INNER') || isKw('LEFT')) {
        let left = false;
        if (isKw('LEFT')) { next(); left = true; } else if (isKw('INNER')) next();
        kw('JOIN', 'нужно JOIN таблица ON условие');
        const t2 = ident('таблицы после JOIN');
        kw('ON', 'после JOIN таблица нужно ON условие связи');
        joins.push({ table: t2, on: expr(), left });
      }
      let where = null, group = null, order = [], limit = null;
      if (isKw('WHERE')) { next(); where = expr(); }
      if (isKw('GROUP')) { next(); kw('BY', 'GROUP BY'); group = ident('столбца после GROUP BY'); }
      if (isKw('ORDER')) {
        next(); kw('BY', 'нужно ORDER BY столбец');
        do {
          if (order.length) next();
          const e = expr();
          let desc = false;
          if (isKw('DESC')) { next(); desc = true; } else if (isKw('ASC')) next();
          order.push({ e, desc });
        } while (isOp(','));
      }
      if (isKw('LIMIT')) { next(); const n = next(); if (n.t !== 'num') throw err('после LIMIT пишут число'); limit = n.v; }
      return { k: 'select', distinct, cols, table, joins, where, group, order, limit };
    }

    let stmt;
    const first = peek();
    if (isKw('SELECT')) stmt = select();
    else if (isKw('INSERT')) {
      next(); kw('INTO', 'нужно INSERT INTO таблица');
      const table = ident('таблицы');
      let cols = null;
      if (isOp('(')) { next(); cols = [ident('столбца')]; while (isOp(',')) { next(); cols.push(ident('столбца')); } op(')'); }
      kw('VALUES', 'после INSERT INTO таблица нужно VALUES (...)');
      const rows = [];
      do {
        if (rows.length) next();
        op('(', 'значения пишут в скобках: VALUES (1, \'Айбек\')');
        const r = [expr()];
        while (isOp(',')) { next(); r.push(expr()); }
        op(')');
        rows.push(r);
      } while (isOp(','));
      stmt = { k: 'insert', table, cols, rows };
    } else if (isKw('UPDATE')) {
      next();
      const table = ident('таблицы');
      kw('SET', 'нужно UPDATE таблица SET столбец = значение');
      const sets = [];
      do { if (sets.length) next(); const c = ident('столбца'); op('=', 'в SET нужно столбец = значение'); sets.push([c, expr()]); } while (isOp(','));
      let where = null;
      if (isKw('WHERE')) { next(); where = expr(); }
      stmt = { k: 'update', table, sets, where };
    } else if (isKw('DELETE')) {
      next(); kw('FROM', 'нужно DELETE FROM таблица');
      const table = ident('таблицы');
      let where = null;
      if (isKw('WHERE')) { next(); where = expr(); }
      stmt = { k: 'delete', table, where };
    } else if (isKw('CREATE')) {
      next(); kw('TABLE', 'нужно CREATE TABLE имя (...)');
      let ifNot = false;
      if (peek().t === 'id' && peek().v.toUpperCase() === 'IF') { next(); kw('NOT', 'нужно IF NOT EXISTS'); const e = next(); if (!e.v || e.v.toUpperCase() !== 'EXISTS') throw err('нужно IF NOT EXISTS'); ifNot = true; }
      const table = ident('таблицы');
      op('(');
      const cols = [];
      do {
        if (cols.length) next();
        const c = ident('столбца');
        while (peek().t === 'id' || (peek().t === 'op' && peek().v === '(') || peek().t === 'num' || (peek().t === 'kw' && peek().v === 'NOT') || (peek().t === 'kw' && peek().v === 'NULL')) {
          const t = next();
          if (t.t === 'op') { while (!isOp(')')) next(); next(); }
        }
        cols.push(c);
      } while (isOp(','));
      op(')');
      stmt = { k: 'create', table, cols, ifNot };
    } else throw err('запрос начинается с SELECT, INSERT, UPDATE, DELETE или CREATE, а не с «' + (first.v || '') + '»');
    if (isOp(';')) next();
    if (peek().t !== 'eof') throw err('лишнее в конце запроса: «' + peek().v + '»');
    return stmt;
  }

  // ---- выполнение
  const tableOf = (db, name) => {
    const k = Object.keys(db).find(x => x.toLowerCase() === name.toLowerCase());
    if (!k) throw err('нет таблицы ' + name + (Object.keys(db).length ? ' — есть: ' + Object.keys(db).join(', ') : ''));
    return db[k];
  };
  const colIdx = (t, name) => {
    const low = name.toLowerCase();
    let i = t.cols.findIndex(c => c.toLowerCase() === low);
    // после JOIN столбцы называются «таблица.столбец»; без префикса — если имя однозначно
    if (i < 0 && t.qual) {
      const hits = t.qual.map((q, k) => (q.toLowerCase() === low || q.toLowerCase().endsWith('.' + low) ? k : -1)).filter(k => k >= 0);
      if (hits.length > 1) throw err('столбец ' + name + ' есть в нескольких таблицах — укажи таблицу: ' + t.qual.filter(q => q.toLowerCase().endsWith('.' + low)).join(' или '));
      if (hits.length === 1) i = hits[0];
    }
    if (i < 0) throw err('нет столбца ' + name + ' — есть: ' + (t.qual || t.cols).join(', '));
    return i;
  };
  const likeRe = pat => new RegExp('^' + String(pat).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
  const cmpVals = (a, b) => (a === b ? 0 : a === null ? -1 : b === null ? 1 : typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'ru'));

  function ev(e, t, row, group) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'col': return row[colIdx(t, e.name)];
      case 'agg': {
        if (!group) throw err(e.fn + '() можно использовать только в списке столбцов SELECT, не в WHERE');
        const vals = e.e ? group.map(r => ev(e.e, t, r)).filter(v => v !== null) : group;
        if (e.fn === 'COUNT') return vals.length;
        if (!vals.length) return null;
        if (e.fn === 'SUM') return vals.reduce((a, b) => a + b, 0);
        if (e.fn === 'AVG') return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) / 100;
        if (e.fn === 'MIN') return vals.reduce((a, b) => (cmpVals(a, b) <= 0 ? a : b));
        return vals.reduce((a, b) => (cmpVals(a, b) >= 0 ? a : b));
      }
      case 'bin': {
        const a = ev(e.a, t, row, group), b = ev(e.b, t, row, group);
        if (a === null || b === null) return null;
        if (typeof a !== 'number' || typeof b !== 'number') throw err('арифметика ' + e.op + ' — только с числами');
        if (e.op === '/' && b === 0) throw err('деление на ноль');
        return e.op === '+' ? a + b : e.op === '-' ? a - b : e.op === '*' ? a * b : a / b;
      }
      case 'cmp': {
        const a = ev(e.a, t, row, group), b = ev(e.b, t, row, group);
        if (a === null || b === null) return false;
        const c = cmpVals(a, b);
        return { '=': c === 0, '!=': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[e.op];
      }
      case 'and': return !!ev(e.a, t, row, group) && !!ev(e.b, t, row, group);
      case 'or': return !!ev(e.a, t, row, group) || !!ev(e.b, t, row, group);
      case 'not': return !ev(e.e, t, row, group);
      case 'like': { const a = ev(e.a, t, row, group); return a !== null && likeRe(ev(e.b, t, row, group)).test(String(a)) !== e.neg; }
      case 'between': { const a = ev(e.a, t, row, group); return a !== null && (cmpVals(a, ev(e.lo, t, row, group)) >= 0 && cmpVals(a, ev(e.hi, t, row, group)) <= 0) !== e.neg; }
      case 'in': { const a = ev(e.a, t, row, group); return e.list.some(x => cmpVals(a, ev(x, t, row, group)) === 0) !== e.neg; }
      case 'isnull': return (ev(e.a, t, row, group) === null) !== e.neg;
    }
    throw err('непонятное выражение');
  }
  const hasAgg = e => !!e && (e.k === 'agg' || ['a', 'b', 'e', 'lo', 'hi'].some(k => e[k] && typeof e[k] === 'object' && hasAgg(e[k])) || (e.list || []).some(hasAgg));
  const label = e => (e.k === 'col' ? e.name : e.k === 'agg' ? e.fn + '(' + (e.e ? label(e.e) : '*') + ')' : e.k === 'lit' ? String(e.v) : 'выражение');

  function run(q, db) {
    const s = parse(q);
    if (s.k === 'create') {
      if (Object.keys(db).some(x => x.toLowerCase() === s.table.toLowerCase())) { if (s.ifNot) return { changed: 0 }; throw err('таблица ' + s.table + ' уже есть'); }
      db[s.table] = { cols: s.cols, rows: [] };
      return { changed: 0 };
    }
    const t = tableOf(db, s.table);
    if (s.k === 'insert') {
      const idx = s.cols ? s.cols.map(c => colIdx(t, c)) : t.cols.map((_, i) => i);
      let lastId;
      s.rows.forEach(r => {
        if (r.length !== idx.length) throw err('в VALUES ' + r.length + ' значений, а столбцов ' + idx.length);
        const row = t.cols.map(() => null);
        r.forEach((e, i) => { row[idx[i]] = ev(e, t, row); });
        // id без значения нумеруется сам, как INTEGER PRIMARY KEY
        if (t.cols[0].toLowerCase() === 'id' && row[0] === null) row[0] = t.rows.reduce((m, x) => Math.max(m, typeof x[0] === 'number' ? x[0] : 0), 0) + 1;
        lastId = row[0];
        t.rows.push(row);
      });
      return { changed: s.rows.length, lastId };
    }
    if (s.k === 'update') {
      const idx = s.sets.map(([c]) => colIdx(t, c));
      let n = 0;
      t.rows.forEach(row => {
        if (s.where && !ev(s.where, t, row)) return;
        const vals = s.sets.map(([, e]) => ev(e, t, row));
        idx.forEach((i, k) => { row[i] = vals[k]; });
        n++;
      });
      return { changed: n };
    }
    if (s.k === 'delete') {
      const before = t.rows.length;
      t.rows = t.rows.filter(row => s.where && !ev(s.where, t, row));
      return { changed: before - t.rows.length };
    }
    // SELECT (с JOIN — сначала склеиваем таблицы)
    let src = t;
    if (s.joins && s.joins.length) {
      const name1 = Object.keys(db).find(x => x.toLowerCase() === s.table.toLowerCase());
      src = { cols: t.cols.map(c => name1 + '.' + c), rows: t.rows.map(r => r.slice()) };
      src.qual = src.cols;
      s.joins.forEach(j => {
        const t2 = tableOf(db, j.table), name2 = Object.keys(db).find(x => x.toLowerCase() === j.table.toLowerCase());
        const cols = src.cols.concat(t2.cols.map(c => name2 + '.' + c));
        const joined = { cols, qual: cols, rows: [] };
        src.rows.forEach(r1 => {
          let any = false;
          t2.rows.forEach(r2 => { const row = r1.concat(r2); if (ev(j.on, joined, row)) { joined.rows.push(row); any = true; } });
          if (!any && j.left) joined.rows.push(r1.concat(t2.cols.map(() => null)));
        });
        src = joined;
      });
    }
    let rows = src.rows.filter(row => !s.where || ev(s.where, src, row));
    const star = s.cols.length === 1 && s.cols[0].star;
    const agg = !star && s.cols.some(c => hasAgg(c.e));
    let out;
    if (s.group || agg) {
      const groups = new Map();
      rows.forEach(r => { const k = s.group ? JSON.stringify(r[colIdx(src, s.group)]) : ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
      if (!s.group && !groups.size) groups.set('', []);
      if (star) throw err('с GROUP BY пишут столбцы и функции, а не *');
      out = Array.from(groups.values()).map(g => ({ row: g[0] || src.cols.map(() => null), vals: s.cols.map(c => ev(c.e, src, g[0] || src.cols.map(() => null), g)), g }));
    } else out = rows.map(r => ({ row: r, vals: star ? r.slice() : s.cols.map(c => ev(c.e, src, r)) }));
    if (s.order.length) {
      out.sort((x, y) => {
        for (const o of s.order) {
          const named = !star && s.cols.findIndex(c => c.as && o.e.k === 'col' && c.as.toLowerCase() === o.e.name.toLowerCase());
          const a = named >= 0 && named !== false ? x.vals[named] : ev(o.e, src, x.row, x.g), b = named >= 0 && named !== false ? y.vals[named] : ev(o.e, src, y.row, y.g);
          const c = cmpVals(a, b);
          if (c) return o.desc ? -c : c;
        }
        return 0;
      });
    }
    let vals = out.map(x => x.vals);
    if (s.distinct) { const seen = new Set(); vals = vals.filter(v => { const k = JSON.stringify(v); if (seen.has(k)) return false; seen.add(k); return true; }); }
    if (s.limit !== null) vals = vals.slice(0, s.limit);
    return { cols: star ? src.cols.slice() : s.cols.map(c => c.as || label(c.e)), rows: vals, ordered: s.order.length > 0 };
  }

  const clone = db => JSON.parse(JSON.stringify(db));
  // для проверки задания: тот же ли результат, что у эталонного запроса
  function same(a, b) {
    if (a.rows && b.rows) {
      if (a.rows.length !== b.rows.length || a.cols.length !== b.cols.length) return false;
      const k = r => JSON.stringify(r);
      if (b.ordered) return a.rows.every((r, i) => k(r) === k(b.rows[i]));
      return JSON.stringify(a.rows.map(k).sort()) === JSON.stringify(b.rows.map(k).sort());
    }
    return false;
  }
  return { run, parse, tokenize, clone, same, SqlError };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SQL;
