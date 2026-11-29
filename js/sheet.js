/* Учебная электронная таблица (7 класс, уроки по Excel): формулы как в Excel — английские и русские имена функций.
   Sheet.create(cells) → лист; sheet.value('B2'), sheet.set('C2', '=A2*B2'), sheet.display('C2').
   Формулы: = + - * / ^ & ( ), сравнения = <> < > <= >=, ссылки A1, $A$1, диапазоны A1:B5, аргументы через ; или ,
   Функции: SUM/СУММ, AVERAGE/СРЗНАЧ, MAX/МАКС, MIN/МИН, COUNT/СЧЁТ, COUNTA/СЧЁТЗ, COUNTIF/СЧЁТЕСЛИ, SUMIF/СУММЕСЛИ,
   IF/ЕСЛИ, AND/И, OR/ИЛИ, NOT/НЕ, ROUND/ОКРУГЛ, ABS, SQRT/КОРЕНЬ, POWER/СТЕПЕНЬ, LEN/ДЛСТР, UPPER/ПРОПИСН,
   LOWER/СТРОЧН, CONCATENATE/СЦЕПИТЬ, MEDIAN/МЕДИАНА.
   Sheet.shift(formula, dr, dc) — как формула изменится при копировании (ссылки без $ сдвигаются). */
const Sheet = (function () {
  'use strict';
  const ERR = s => ({ err: s });
  const isErr = v => v && typeof v === 'object' && 'err' in v;
  const colNum = s => s.toUpperCase().split('').reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0);
  const colName = n => { let s = ''; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const parseRef = r => { const m = /^\$?([A-Za-z]{1,2})\$?(\d+)$/.exec(r); return m ? { c: colNum(m[1]), r: +m[2] } : null; };
  const refName = (c, r) => colName(c) + r;

  const NAMES = {
    SUM: 'SUM', 'СУММ': 'SUM', AVERAGE: 'AVERAGE', 'СРЗНАЧ': 'AVERAGE', MAX: 'MAX', 'МАКС': 'MAX', MIN: 'MIN', 'МИН': 'MIN',
    COUNT: 'COUNT', 'СЧЁТ': 'COUNT', 'СЧЕТ': 'COUNT', COUNTA: 'COUNTA', 'СЧЁТЗ': 'COUNTA', 'СЧЕТЗ': 'COUNTA',
    COUNTIF: 'COUNTIF', 'СЧЁТЕСЛИ': 'COUNTIF', 'СЧЕТЕСЛИ': 'COUNTIF', SUMIF: 'SUMIF', 'СУММЕСЛИ': 'SUMIF',
    IF: 'IF', 'ЕСЛИ': 'IF', AND: 'AND', 'И': 'AND', OR: 'OR', 'ИЛИ': 'OR', NOT: 'NOT', 'НЕ': 'NOT',
    ROUND: 'ROUND', 'ОКРУГЛ': 'ROUND', ABS: 'ABS', SQRT: 'SQRT', 'КОРЕНЬ': 'SQRT', POWER: 'POWER', 'СТЕПЕНЬ': 'POWER',
    LEN: 'LEN', 'ДЛСТР': 'LEN', UPPER: 'UPPER', 'ПРОПИСН': 'UPPER', LOWER: 'LOWER', 'СТРОЧН': 'LOWER',
    CONCATENATE: 'CONCATENATE', 'СЦЕПИТЬ': 'CONCATENATE', MEDIAN: 'MEDIAN', 'МЕДИАНА': 'MEDIAN'
  };

  // ---- токены и разбор формулы
  function tokenize(src) {
    const out = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"') { let j = i + 1, v = ''; while (j < src.length && src[j] !== '"') v += src[j++]; if (j >= src.length) throw 'не закрыта кавычка'; out.push({ t: 'str', v }); i = j + 1; continue; }
      const num = /^\d+([.,]\d+)?/.exec(src.slice(i));
      if (num && !/^[A-Za-z]/.test(src.slice(i + num[0].length))) { out.push({ t: 'num', v: parseFloat(num[0].replace(',', '.')) }); i += num[0].length; continue; }
      const ref = /^\$?[A-Za-z]{1,2}\$?\d+(:\$?[A-Za-z]{1,2}\$?\d+)?/.exec(src.slice(i));
      if (ref && !/^[\p{L}(]/u.test(src.slice(i + ref[0].length))) { out.push({ t: 'ref', v: ref[0] }); i += ref[0].length; continue; }
      const id = /^[\p{L}_][\p{L}\p{N}_.]*/u.exec(src.slice(i));
      if (id) { out.push({ t: 'id', v: id[0].toUpperCase() }); i += id[0].length; continue; }
      const op = ['<=', '>=', '<>'].find(o => src.startsWith(o, i)) || ('+-*/^&=<>();,%'.includes(c) ? c : null);
      if (!op) throw 'непонятный символ «' + c + '»';
      out.push({ t: 'op', v: op }); i += op.length;
    }
    return out;
  }
  function parse(src) {
    const T = tokenize(src);
    let p = 0;
    const peek = () => T[p] || { t: 'eof' };
    const isOp = v => peek().t === 'op' && peek().v === v;
    const next = () => T[p++];
    function cmp() {
      let a = cat();
      while (['=', '<>', '<', '>', '<=', '>='].includes(peek().v) && peek().t === 'op') { const o = next().v; a = { k: 'bin', o, a, b: cat() }; }
      return a;
    }
    function cat() { let a = add(); while (isOp('&')) { next(); a = { k: 'bin', o: '&', a, b: add() }; } return a; }
    function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = next().v; a = { k: 'bin', o, a, b: mul() }; } return a; }
    function mul() { let a = pow(); while (isOp('*') || isOp('/')) { const o = next().v; a = { k: 'bin', o, a, b: pow() }; } return a; }
    function pow() { let a = un(); while (isOp('^')) { next(); a = { k: 'bin', o: '^', a, b: un() }; } return a; }
    function un() { if (isOp('-')) { next(); return { k: 'neg', e: un() }; } if (isOp('+')) { next(); return un(); } let e = atom(); if (isOp('%')) { next(); e = { k: 'bin', o: '/', a: e, b: { k: 'num', v: 100 } }; } return e; }
    function atom() {
      const t = next();
      if (!t) throw 'формула оборвалась';
      if (t.t === 'num') return { k: 'num', v: t.v };
      if (t.t === 'str') return { k: 'str', v: t.v };
      if (t.t === 'ref') return t.v.includes(':') ? { k: 'range', v: t.v } : { k: 'ref', v: t.v };
      if (t.t === 'id') {
        if (t.v === 'ИСТИНА' || t.v === 'TRUE') return { k: 'num', v: 1, bool: true };
        if (t.v === 'ЛОЖЬ' || t.v === 'FALSE') return { k: 'num', v: 0, bool: true };
        if (!isOp('(')) throw 'после имени функции ' + t.v + ' нужны скобки';
        next();
        const args = [];
        if (!isOp(')')) { do { if (args.length) next(); args.push(cmp()); } while (isOp(';') || isOp(',')); }
        if (!isOp(')')) throw 'не хватает закрывающей скобки';
        next();
        if (!NAMES[t.v]) return { k: 'bad', name: t.v };
        return { k: 'fn', name: NAMES[t.v], args };
      }
      if (t.t === 'op' && t.v === '(') { const e = cmp(); if (!isOp(')')) throw 'не хватает закрывающей скобки'; next(); return e; }
      throw 'неожиданное «' + t.v + '»';
    }
    const e = cmp();
    if (peek().t !== 'eof') throw 'лишнее в конце формулы: «' + peek().v + '»';
    return e;
  }

  // критерий СЧЁТЕСЛИ: ">5", "<>Ош", "Ош", 5
  function crit(c) {
    const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(String(c));
    const op = m[1] || '=', rhs = m[2], num = rhs !== '' && !isNaN(+rhs.replace(',', '.')) ? +rhs.replace(',', '.') : null;
    return v => {
      const a = num !== null && typeof v === 'number' ? v : String(v === null ? '' : v).toLowerCase();
      const b = num !== null && typeof v === 'number' ? num : rhs.toLowerCase();
      return { '=': a === b, '<>': a !== b, '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b }[op];
    };
  }

  function create(cells) {
    const raw = Object.assign({}, cells);
    const cache = {};
    const sheet = {
      raw,
      set(ref, v) { raw[ref.toUpperCase()] = v; for (const k in cache) delete cache[k]; },
      get: ref => raw[ref.toUpperCase()],
      value(ref, stack) {
        ref = ref.toUpperCase().replace(/\$/g, '');
        if (ref in cache) return cache[ref];
        stack = stack || [];
        if (stack.includes(ref)) return ERR('#ЦИКЛ!');
        let v = raw[ref];
        if (v === undefined || v === '') v = null;
        else if (typeof v === 'string' && v.startsWith('=')) {
          try { v = evalNode(parse(v.slice(1)), stack.concat(ref)); }
          catch (e) { v = ERR(typeof e === 'string' ? '#ОШИБКА: ' + e : '#ОШИБКА'); }
          if (Array.isArray(v)) v = ERR('#ЗНАЧ!');
        } else if (typeof v === 'string' && v.trim() !== '' && !isNaN(+v.replace(',', '.'))) v = +v.replace(',', '.');
        cache[ref] = v;
        return v;
      },
      display(ref) {
        const v = sheet.value(ref);
        if (v === null) return '';
        if (isErr(v)) return v.err;
        if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100).replace('.', ',');
        if (typeof v === 'boolean') return v ? 'ИСТИНА' : 'ЛОЖЬ';
        return String(v);
      },
      range(a, b) {
        const p = parseRef(a), q = parseRef(b), out = [];
        for (let r = Math.min(p.r, q.r); r <= Math.max(p.r, q.r); r++) for (let c = Math.min(p.c, q.c); c <= Math.max(p.c, q.c); c++) out.push(refName(c, r));
        return out;
      }
    };
    function evalNode(n, stack) {
      const num = v => {
        if (isErr(v)) throw v;
        if (v === null) return 0;
        if (typeof v === 'boolean') return +v;
        if (typeof v === 'number') return v;
        throw ERR('#ЗНАЧ!');
      };
      const flat = args => args.flatMap(a => (a.k === 'range' ? sheet.range(...a.v.replace(/\$/g, '').split(':')).map(r => sheet.value(r, stack)) : [evalNode(a, stack)]));
      const nums = args => flat(args).filter(v => typeof v === 'number');
      try {
        switch (n.k) {
          case 'num': return n.bool ? !!n.v : n.v;
          case 'str': return n.v;
          case 'ref': { if (!parseRef(n.v)) return ERR('#ССЫЛ!'); return sheet.value(n.v, stack); }
          case 'range': return ERR('#ЗНАЧ!');
          case 'bad': return ERR('#ИМЯ?');
          case 'neg': return -num(evalNode(n.e, stack));
          case 'bin': {
            const a = evalNode(n.a, stack), b = evalNode(n.b, stack);
            if (isErr(a)) return a;
            if (isErr(b)) return b;
            if (n.o === '&') return (a === null ? '' : typeof a === 'number' ? String(a) : String(a)) + (b === null ? '' : String(b));
            if (['=', '<>', '<', '>', '<=', '>='].includes(n.o)) {
              const x = typeof a === 'string' ? a.toLowerCase() : a === null ? 0 : a, y = typeof b === 'string' ? b.toLowerCase() : b === null ? 0 : b;
              return { '=': x === y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[n.o];
            }
            const x = num(a), y = num(b);
            if (n.o === '/' && y === 0) return ERR('#ДЕЛ/0!');
            return n.o === '+' ? x + y : n.o === '-' ? x - y : n.o === '*' ? x * y : n.o === '/' ? x / y : Math.pow(x, y);
          }
          case 'fn': {
            const A = n.args;
            switch (n.name) {
              case 'SUM': return nums(A).reduce((s, x) => s + x, 0);
              case 'AVERAGE': { const v = nums(A); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : ERR('#ДЕЛ/0!'); }
              case 'MAX': { const v = nums(A); return v.length ? Math.max(...v) : 0; }
              case 'MIN': { const v = nums(A); return v.length ? Math.min(...v) : 0; }
              case 'MEDIAN': { const v = nums(A).sort((a, b) => a - b); if (!v.length) return ERR('#ЧИСЛО!'); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
              case 'COUNT': return nums(A).length;
              case 'COUNTA': return flat(A).filter(v => v !== null && v !== '').length;
              case 'COUNTIF': { const f = crit(evalNode(A[1], stack)); return flat([A[0]]).filter(f).length; }
              case 'SUMIF': {
                const f = crit(evalNode(A[1], stack)), vals = flat([A[0]]), sums = A[2] ? flat([A[2]]) : vals;
                return vals.reduce((s, v, i) => s + (f(v) && typeof sums[i] === 'number' ? sums[i] : 0), 0);
              }
              case 'IF': { const c = evalNode(A[0], stack); if (isErr(c)) return c; return (typeof c === 'number' ? c !== 0 : !!c) ? (A[1] ? evalNode(A[1], stack) : true) : (A[2] ? evalNode(A[2], stack) : false); }
              case 'AND': return flat(A).every(v => !!v);
              case 'OR': return flat(A).some(v => !!v);
              case 'NOT': return !evalNode(A[0], stack);
              case 'ROUND': { const k = A[1] ? num(evalNode(A[1], stack)) : 0; const f = Math.pow(10, k); return Math.round(num(evalNode(A[0], stack)) * f) / f; }
              case 'ABS': return Math.abs(num(evalNode(A[0], stack)));
              case 'SQRT': { const x = num(evalNode(A[0], stack)); return x < 0 ? ERR('#ЧИСЛО!') : Math.sqrt(x); }
              case 'POWER': return Math.pow(num(evalNode(A[0], stack)), num(evalNode(A[1], stack)));
              case 'LEN': return String(evalNode(A[0], stack) ?? '').length;
              case 'UPPER': return String(evalNode(A[0], stack) ?? '').toUpperCase();
              case 'LOWER': return String(evalNode(A[0], stack) ?? '').toLowerCase();
              case 'CONCATENATE': return flat(A).map(v => (v === null ? '' : String(v))).join('');
            }
          }
        }
      } catch (e) { if (isErr(e)) return e; throw e; }
      return ERR('#ОШИБКА');
    }
    return sheet;
  }

  // копирование формулы: ссылки без $ сдвигаются на (dr, dc)
  function shift(formula, dr, dc) {
    if (typeof formula !== 'string' || !formula.startsWith('=')) return formula;
    let inStr = false;
    return formula.replace(/"[^"]*"|(\$?)([A-Za-z]{1,2})(\$?)(\d+)(?![\p{L}(])/gu, (m, cAbs, col, rAbs, row) => {
      if (m.startsWith('"')) return m;
      const c = cAbs ? col.toUpperCase() : colName(Math.max(1, colNum(col) + dc));
      const r = rAbs ? row : String(Math.max(1, +row + dr));
      return cAbs + c + rAbs + r;
    });
  }

  // таблица из строк: [['Товар', 'Цена'], ['Чай', 20]] → { A1: 'Товар', B1: 'Цена', A2: 'Чай', B2: 20 }
  function fromRows(rows) {
    const cells = {};
    rows.forEach((row, r) => row.forEach((v, c) => { if (v !== null && v !== undefined && v !== '') cells[refName(c + 1, r + 1)] = v; }));
    return cells;
  }
  return { create, parse, shift, fromRows, parseRef, refName, colName, isErr };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Sheet;
