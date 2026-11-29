/* =========================================================================
   Мини-интерпретатор подмножества Python для тренажёра.

   Py.run(code, opts)        — выполнить целиком → {ok, output, error, errorLine, steps, vars, trace}
   Py.steps(code, opts)      — генератор шагов: после каждой строки {line, vars, out}
   Py.evalExpr(expr, vars)   — вычислить одно выражение с заданными переменными
   Py.check(code)            — только проверка синтаксиса → null или {msg, line}

   opts:
     inputs    — массив значений для input()
     builtins  — свои функции игры: { forward(){...}, wall_ahead(){ return true } }
     maxSteps  — лимит шагов (по умолчанию 10000)
     trace     — для run(): собрать массив шагов со снимками переменных
   ========================================================================= */
(function (root) {
  'use strict';

  class PyError extends Error {
    constructor(msg, line, type) {
      super(line ? 'Строка ' + line + ': ' + msg : msg.charAt(0).toUpperCase() + msg.slice(1));
      this.msg = msg;
      this.line = line || null;
      this.type = type || guessType(msg);   // для try — except: ValueError, ZeroDivisionError…
    }
  }
  // тип исключения Python по тексту ошибки интерпретатора
  function guessType(msg) {
    if (/делени[ея] на ноль|деления на 0/.test(msg)) return 'ZeroDivisionError';
    if (/не может превратить|нет в списке|элемента .* нет/.test(msg)) return 'ValueError';
    if (/вне диапазона|из пустого списка/.test(msg)) return 'IndexError';
    if (/не определен/.test(msg)) return 'NameError';
    if (/нет ключа/.test(msg)) return 'KeyError';
    if (/нет атрибута|нет метода/.test(msg)) return 'AttributeError';
    if (/нет файла/.test(msg)) return 'FileNotFoundError';
    return 'TypeError';
  }
  // иерархия исключений: except ArithmeticError ловит и ZeroDivisionError
  const EXC_PARENT = {
    Exception: null, ArithmeticError: 'Exception', ZeroDivisionError: 'ArithmeticError', LookupError: 'Exception',
    IndexError: 'LookupError', KeyError: 'LookupError', ValueError: 'Exception', TypeError: 'Exception',
    NameError: 'Exception', AttributeError: 'Exception', OSError: 'Exception', FileNotFoundError: 'OSError',
    AssertionError: 'Exception', RuntimeError: 'Exception', OperationalError: 'Exception'
  };

  // ---------------------------------------------------------------- значения
  // int → number, float → PyFloat, bool → boolean, None → null, str → string,
  // list → Array, tuple → PyTuple, range → PyRange, функция → PyFunc
  class PyFloat { constructor(v) { this.v = v; } }
  class PyTuple { constructor(items) { this.items = items; } }
  class PyFunc { constructor(name, fn, user) { this.name = name; this.fn = fn; this.user = user || null; } }
  class PyModule { constructor(name, attrs) { this.name = name; this.attrs = attrs; } }   // math, random
  class Ret { constructor(v) { this.v = v; } }   // результат return, всплывает через блоки и циклы
  // dict и set: ключи хранятся в Map по «отпечатку» значения (keyOf), порядок добавления сохраняется
  class PyDict { constructor() { this.m = new Map(); } }
  class PySet { constructor() { this.m = new Map(); } }
  class PyClass { constructor(name, base, attrs) { this.name = name; this.base = base; this.attrs = attrs; } }
  class PyObject { constructor(cls) { this.cls = cls; this.attrs = Object.create(null); } }
  class PySuper { constructor(cls, self) { this.cls = cls; this.self = self; } }
  class PyExc { constructor(type, msg, args) { this.type = type; this.msg = msg; this.args = args || []; } }
  class PyRange {
    constructor(start, stop, step) { this.start = start; this.stop = stop; this.step = step; }
    get length() {
      const n = this.step > 0 ? Math.ceil((this.stop - this.start) / this.step)
                              : Math.ceil((this.start - this.stop) / -this.step);
      return Math.max(0, n);
    }
    at(i) { return this.start + i * this.step; }
    *[Symbol.iterator]() { for (let i = 0, n = this.length; i < n; i++) yield this.at(i); }
  }

  const isFloat = v => v instanceof PyFloat;
  const isNum = v => typeof v === 'number' || typeof v === 'boolean' || v instanceof PyFloat;
  const isIntLike = v => typeof v === 'number' || typeof v === 'boolean';
  const numVal = v => (v instanceof PyFloat ? v.v : +v);
  const mkNum = (v, float) => (float ? new PyFloat(v) : v);

  function typeName(v) {
    if (v === null) return 'NoneType';
    if (typeof v === 'boolean') return 'bool';
    if (typeof v === 'number') return 'int';
    if (typeof v === 'string') return 'str';
    if (v instanceof PyFloat) return 'float';
    if (Array.isArray(v)) return 'list';
    if (v instanceof PyTuple) return 'tuple';
    if (v instanceof PyRange) return 'range';
    if (v instanceof PyFunc) return v.isType ? 'type' : 'function';
    if (v instanceof PyModule) return 'module';
    if (v instanceof PyDict) return 'dict';
    if (v instanceof PySet) return 'set';
    if (v instanceof PyClass) return 'type';
    if (v instanceof PyObject) return v.cls.name;
    if (v instanceof PyExc) return v.type;
    if (v && v.pyType) return v.pyType;   // date, timedelta, файл
    return 'object';
  }

  // «отпечаток» ключа словаря / элемента множества: 1 и 1.0 и True — один ключ, как в Python
  let objIds = new WeakMap(), nextId = 1;
  function keyOf(v, ctx) {
    if (v === null) return 'N';
    if (typeof v === 'boolean' || typeof v === 'number') return 'n' + (+v);
    if (v instanceof PyFloat) return 'n' + v.v;
    if (typeof v === 'string') return 's' + v;
    if (v instanceof PyTuple) return 't(' + v.items.map(x => keyOf(x, ctx)).join(',') + ')';
    if (v instanceof PyObject || v instanceof PyClass || v instanceof PyFunc || (v && v.pyType)) {
      if (!objIds.has(v)) objIds.set(v, nextId++);
      return 'o' + objIds.get(v);
    }
    const msg = 'тип ' + typeName(v) + ' нельзя использовать как ключ словаря или элемент множества — он изменяемый (возьмите кортеж или строку)';
    throw new PyError(msg, ctx ? ctx.line : null, 'TypeError');
  }

  function fmtFloat(x) {
    if (Number.isNaN(x)) return 'nan';
    if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
    if (Object.is(x, -0)) return '-0.0';
    const a = Math.abs(x);
    let s;
    if (a !== 0 && (a >= 1e16 || a < 1e-4)) s = x.toExponential();
    else if (Number.isInteger(x)) return x.toFixed(0) + '.0';
    else s = String(x);
    return s.replace(/e([+-])(\d)$/, 'e$10$2');
  }

  function reprStr(s) {
    const q = s.includes("'") && !s.includes('"') ? '"' : "'";
    let r = s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
    if (q === "'") r = r.replace(/'/g, "\\'");
    return q + r + q;
  }

  function repr(v, ctx) {
    if (v === null) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'string') return reprStr(v);
    if (v instanceof PyFloat) return fmtFloat(v.v);
    if (Array.isArray(v)) return '[' + v.map(x => repr(x, ctx)).join(', ') + ']';
    if (v instanceof PyTuple) return '(' + v.items.map(x => repr(x, ctx)).join(', ') + (v.items.length === 1 ? ',' : '') + ')';
    if (v instanceof PyDict) return '{' + Array.from(v.m.values()).map(([k, x]) => repr(k, ctx) + ': ' + repr(x, ctx)).join(', ') + '}';
    if (v instanceof PySet) return v.m.size ? '{' + Array.from(v.m.values()).map(x => repr(x, ctx)).join(', ') + '}' : 'set()';
    if (v instanceof PyClass) return "<class '" + v.name + "'>";
    if (v instanceof PyObject) {
      const f = ctx && classAttr(v.cls, '__repr__');
      if (f instanceof PyFunc) return str(f.fn([v], {}, ctx));
      return '<' + v.cls.name + ' object>';
    }
    if (v instanceof PyExc) return v.type + '(' + v.args.map(x => repr(x, ctx)).join(', ') + ')';
    if (v && v.pyRepr) return v.pyRepr();
    if (v instanceof PyRange) return 'range(' + v.start + ', ' + v.stop + (v.step !== 1 ? ', ' + v.step : '') + ')';
    if (v instanceof PyFunc) return v.isType ? "<class '" + v.name + "'>" : '<функция ' + v.name + '>';
    if (v instanceof PyModule) return "<module '" + v.name + "'>";
    return String(v);
  }

  // str(): у объекта своего класса — его метод __str__ (если есть)
  function str(v, ctx) {
    if (typeof v === 'string') return v;
    if (v instanceof PyObject && ctx) {
      const f = classAttr(v.cls, '__str__') || classAttr(v.cls, '__repr__');
      if (f instanceof PyFunc) {
        const r = f.fn([v], {}, ctx);
        if (typeof r !== 'string') throw new PyError('метод __str__ должен возвращать строку (return "…")', ctx.line, 'TypeError');
        return r;
      }
      if (isExcClass(v.cls)) return v.attrs.args instanceof PyTuple && v.attrs.args.items.length ? str(v.attrs.args.items[0], ctx) : '';
    }
    if (v instanceof PyExc) return v.msg;
    if (v && v.pyStr) return v.pyStr();
    return repr(v, ctx);
  }
  // атрибут класса с учётом наследования (undefined, если нет)
  function classAttr(cls, name) {
    for (let c = cls; c instanceof PyClass; c = c.base) if (name in c.attrs) return c.attrs[name];
    return undefined;
  }
  // базовое встроенное исключение класса (class MyError(ValueError)) или null
  function excBase(cls) {
    let c = cls;
    while (c instanceof PyClass) c = c.base;
    return c instanceof PyFunc && c.isExc ? c.name : null;
  }
  const isExcClass = cls => !!excBase(cls);

  function truthy(v) {
    if (v === null || v === false) return false;
    if (v === true) return true;
    if (typeof v === 'number') return v !== 0;
    if (typeof v === 'string') return v.length > 0;
    if (v instanceof PyFloat) return v.v !== 0;
    if (Array.isArray(v)) return v.length > 0;
    if (v instanceof PyTuple) return v.items.length > 0;
    if (v instanceof PyRange) return v.length > 0;
    if (v instanceof PyDict || v instanceof PySet) return v.m.size > 0;
    return true;
  }

  function pyEq(a, b) {
    if (isNum(a) && isNum(b)) return numVal(a) === numVal(b);
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => pyEq(x, b[i]));
    if (a instanceof PyTuple && b instanceof PyTuple) return pyEq(a.items, b.items);
    if (a instanceof PyDict && b instanceof PyDict) return a.m.size === b.m.size && Array.from(a.m).every(([k, [, v]]) => b.m.has(k) && pyEq(v, b.m.get(k)[1]));
    if (a instanceof PySet && b instanceof PySet) return a.m.size === b.m.size && Array.from(a.m.keys()).every(k => b.m.has(k));
    if (a && a.pyEq) return a.pyEq(b);
    return a === b;
  }

  // JS ↔ Python для подключаемых функций игр
  function toJS(v) {
    if (v instanceof PyFloat) return v.v;
    if (v instanceof PyTuple) return v.items.map(toJS);
    if (Array.isArray(v)) return v.map(toJS);
    return v;
  }
  function fromJS(v) {
    if (v === undefined || v === null) return null;
    if (typeof v === 'number') return Number.isInteger(v) ? v : new PyFloat(v);
    if (Array.isArray(v)) return v.map(fromJS);
    return v;
  }

  // ---------------------------------------------------------------- токенайзер
  const KEYWORDS = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'not', 'and', 'or', 'is',
    'True', 'False', 'None', 'break', 'continue', 'pass', 'def', 'return', 'global', 'import', 'from',
    'class', 'try', 'except', 'finally', 'raise', 'lambda', 'with', 'del', 'assert']);
  const UNSUPPORTED = new Set(['nonlocal', 'yield', 'async', 'await']);
  const OPS3 = ['//=', '**='];
  const OPS2 = ['**', '//', '<<', '>>', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%='];
  const OPS1 = '+-*/%<>=()[]{},:.;|&^@';
  const NAME_RE = /^[\p{L}_][\p{L}\p{N}_]*/u;
  const NUM_RE = /^(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?/;

  function tokenize(code, baseLine) {
    const lines = String(code).replace(/\r\n?/g, '\n').split('\n');
    const toks = [];
    const indents = [0];
    const parens = [];
    const off = (baseLine || 1) - 1;

    for (let li = 0; li < lines.length; li++) {
      const s = lines[li];
      const line = li + 1 + off;
      let i = 0;
      const before = toks.length;

      if (parens.length === 0) {
        let col = 0;
        while (i < s.length && (s[i] === ' ' || s[i] === '\t')) { col += s[i] === '\t' ? 4 : 1; i++; }
        if (i >= s.length || s[i] === '#') continue;
        const top = indents[indents.length - 1];
        if (col > top) {
          indents.push(col);
          toks.push({ t: 'indent', line });
        } else if (col < top) {
          while (col < indents[indents.length - 1]) { indents.pop(); toks.push({ t: 'dedent', line }); }
          if (col !== indents[indents.length - 1]) {
            throw new PyError('неверный отступ — строка не совпадает по отступу ни с одним блоком выше', line);
          }
        }
      }

      while (i < s.length) {
        const c = s[i];
        if (c === ' ' || c === '\t') { i++; continue; }
        if (c === '#') break;
        const rest = s.slice(i);

        // 0b101, 0o17, 0x1F — числа в других системах счисления
        const based = /^0([bB][01]+|[oO][0-7]+|[xX][0-9a-fA-F]+)/.exec(rest);
        if (based && !NAME_RE.test(rest.slice(based[0].length))) {
          const base = { b: 2, o: 8, x: 16 }[based[1][0].toLowerCase()];
          toks.push({ t: 'num', v: parseInt(based[1].slice(1), base), f: false, line });
          i += based[0].length;
          continue;
        }
        let m = NUM_RE.exec(rest);
        if (m && /[\d.]/.test(c)) {
          if (NAME_RE.test(rest.slice(m[0].length))) {
            throw new PyError('имя переменной не может начинаться с цифры: «' + rest.match(/^[\w\p{L}]+/u)[0] + '»', line);
          }
          const f = m[0].includes('.') || /e/i.test(m[0]);
          toks.push({ t: 'num', v: Number(m[0]), f, line });
          i += m[0].length;
          continue;
        }

        const isF = (c === 'f' || c === 'F') && (s[i + 1] === '"' || s[i + 1] === "'");
        if (c === '"' || c === "'" || isF) {
          if (isF) i++;
          const q = s[i];
          if (s.slice(i, i + 3) === q + q + q) throw new PyError('тройные кавычки не поддерживаются — используйте обычные', line);
          let j = i + 1, v = '';
          while (j < s.length && s[j] !== q) {
            if (s[j] === '\\' && j + 1 < s.length) {
              const e = s[j + 1];
              v += e === 'n' ? '\n' : e === 't' ? '\t' : e === '\\' ? '\\' : e === "'" ? "'" : e === '"' ? '"' : '\\' + e;
              j += 2;
            } else v += s[j++];
          }
          if (j >= s.length) throw new PyError('строка не закрыта — не хватает кавычки ' + q, line);
          toks.push({ t: isF ? 'fstr' : 'str', v, line });
          i = j + 1;
          continue;
        }

        m = NAME_RE.exec(rest);
        if (m) {
          toks.push({ t: 'name', v: m[0], line });
          i += m[0].length;
          continue;
        }

        if (rest.startsWith('&&')) throw new PyError('в Python вместо && пишут and', line);
        if (rest.startsWith('||')) throw new PyError('в Python вместо || пишут or', line);
        if (c === '!' && s[i + 1] !== '=') throw new PyError('в Python вместо ! пишут not', line);

        const op = OPS3.find(o => rest.startsWith(o)) || OPS2.find(o => rest.startsWith(o)) || (OPS1.includes(c) ? c : null);
        if (!op) throw new PyError('непонятный символ «' + c + '»', line);
        if (op === '(' || op === '[' || op === '{') parens.push({ v: op, line });
        if (op === ')' || op === ']' || op === '}') {
          if (!parens.length) throw new PyError('лишняя закрывающая скобка «' + op + '»', line);
          parens.pop();
        }
        toks.push({ t: 'op', v: op, line });
        i += op.length;
      }

      if (parens.length === 0 && toks.length > before) toks.push({ t: 'nl', line });
    }

    if (parens.length) {
      const p = parens[parens.length - 1];
      throw new PyError('не закрыта скобка «' + p.v + '»', p.line);
    }
    const last = lines.length + off;
    while (indents.length > 1) { indents.pop(); toks.push({ t: 'dedent', line: last }); }
    toks.push({ t: 'eof', line: last });
    return toks;
  }

  // ---------------------------------------------------------------- парсер
  const CMP_OPS = new Set(['<', '>', '==', '!=', '<=', '>=']);
  const AUG_OPS = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=']);

  class Parser {
    constructor(toks) { this.toks = toks; this.p = 0; this.loops = 0; this.funcs = 0; }
    peek(o) { return this.toks[Math.min(this.p + (o || 0), this.toks.length - 1)]; }
    next() { return this.toks[this.p++]; }
    isOp(v) { const t = this.peek(); return t.t === 'op' && t.v === v; }
    isKw(v) { const t = this.peek(); return t.t === 'name' && t.v === v; }
    err(msg, tok) { return new PyError(msg, (tok || this.peek()).line); }
    expectOp(v, msg) {
      if (!this.isOp(v)) throw this.err(msg || 'ожидалось «' + v + '»');
      return this.next();
    }

    file() {
      const body = [];
      while (this.peek().t !== 'eof') body.push(...this.stmt());
      return body;
    }

    stmt() {
      const t = this.peek();
      if (t.t === 'indent') throw this.err('неверный отступ — лишние пробелы в начале строки');
      if (t.t === 'op' && t.v === '@') {
        const decorators = [];
        while (this.isOp('@')) {
          this.next();
          decorators.push(this.expr());
          if (this.peek().t !== 'nl') throw this.err('после декоратора — новая строка с def');
          this.next();
        }
        if (!this.isKw('def')) throw this.err('после декоратора @… должна идти функция def');
        const d = this.defStmt();
        d.decorators = decorators;
        return [d];
      }
      if (t.t === 'name') {
        switch (t.v) {
          case 'if': return [this.ifStmt()];
          case 'while': return [this.whileStmt()];
          case 'for': return [this.forStmt()];
          case 'def': return [this.defStmt()];
          case 'class': return [this.classStmt()];
          case 'try': return [this.tryStmt()];
          case 'with': return [this.withStmt()];
          case 'elif':
          case 'else': throw this.err(t.v + ' без if — проверьте отступы');
          case 'except':
          case 'finally': throw this.err(t.v + ' без try — проверьте отступы');
        }
        if (UNSUPPORTED.has(t.v)) throw this.err('конструкция ' + t.v + ' не поддерживается в этом тренажёре');
      }
      return this.simpleLine();
    }

    simpleLine() {
      const stmts = [this.simple()];
      while (this.isOp(';')) {
        this.next();
        if (this.peek().t === 'nl') break;
        stmts.push(this.simple());
      }
      const t = this.peek();
      if (t.t !== 'nl' && t.t !== 'eof') {
        const s = stmts[stmts.length - 1];
        if (s.k === 'expr' && s.e.k === 'name' && s.e.v === 'print') throw this.err('print — это функция, нужны скобки: print(...)');
        if (t.t === 'name' && t.v === 'if') throw this.err('if должен стоять в начале строки');
        if (t.t === 'op' && t.v === ':') throw this.err('лишнее двоеточие — оно ставится только после if, elif, else, while, for, def, class, try, except, with');
        throw this.err('синтаксическая ошибка — непонятно, что значит «' + (t.v !== undefined ? t.v : '') + '»');
      }
      if (t.t === 'nl') this.next();
      return stmts;
    }

    // import math [as m], ... | from math import sqrt [as s], ... | from math import *
    importStmt() {
      const t = this.next();
      const name = what => {
        const n = this.peek();
        if (n.t !== 'name' || KEYWORDS.has(n.v)) throw this.err('после ' + what + ' нужно имя модуля, например: import math');
        return this.next().v;
      };
      const alias = () => {
        if (this.peek().t === 'name' && this.peek().v === 'as') { this.next(); return name('as'); }
        return null;
      };
      if (t.v === 'import') {
        const mods = [];
        do { if (mods.length) this.next(); mods.push([name('import'), alias()]); } while (this.isOp(','));
        return { k: 'import', mods, line: t.line };
      }
      const mod = name('from');
      if (!this.isKw('import')) throw this.err('нужно так: from ' + mod + ' import sqrt');
      this.next();
      if (this.isOp('*')) { this.next(); return { k: 'from', mod, names: '*', line: t.line }; }
      const names = [];
      do { if (names.length) this.next(); names.push([name('import'), alias()]); } while (this.isOp(','));
      return { k: 'from', mod, names, line: t.line };
    }

    simple() {
      const t = this.peek();
      if (t.t === 'name' && (t.v === 'pass' || t.v === 'break' || t.v === 'continue')) {
        this.next();
        if (t.v !== 'pass' && this.loops === 0) throw this.err(t.v + ' можно использовать только внутри цикла', t);
        return { k: t.v, line: t.line };
      }
      if (t.t === 'name' && t.v === 'return') {
        this.next();
        if (this.funcs === 0) throw this.err('return можно использовать только внутри функции (после def)', t);
        const n = this.peek();
        const value = n.t === 'nl' || n.t === 'eof' || (n.t === 'op' && n.v === ';') ? null : this.exprList();
        return { k: 'return', value, line: t.line };
      }
      if (t.t === 'name' && (t.v === 'import' || t.v === 'from')) return this.importStmt();
      if (t.t === 'name' && t.v === 'del') {
        this.next();
        const e = this.exprList();
        const targets = e.k === 'tuple' ? e.items : [e];
        targets.forEach(x => { if (x.k !== 'name' && x.k !== 'index' && x.k !== 'attr') throw this.err('после del пишут переменную или элемент: del a[0], del d["ключ"]', t); });
        return { k: 'del', targets, line: t.line };
      }
      if (t.t === 'name' && t.v === 'raise') {
        this.next();
        const n = this.peek();
        const e = n.t === 'nl' || n.t === 'eof' ? null : this.expr();
        return { k: 'raise', e, line: t.line };
      }
      if (t.t === 'name' && t.v === 'assert') {
        this.next();
        const cond = this.expr();
        let msg = null;
        if (this.isOp(',')) { this.next(); msg = this.expr(); }
        return { k: 'assert', cond, msg, line: t.line };
      }
      if (t.t === 'name' && t.v === 'global') {
        this.next();
        const names = [];
        do {
          if (names.length) this.next();
          const n = this.peek();
          if (n.t !== 'name' || KEYWORDS.has(n.v)) throw this.err('после global нужно имя переменной: global score');
          names.push(this.next().v);
        } while (this.isOp(','));
        return { k: 'global', names, line: t.line };
      }
      const e = this.exprList();
      if (this.isOp('=')) {
        const parts = [e];
        while (this.isOp('=')) { this.next(); parts.push(this.exprList()); }
        const value = parts.pop();
        parts.forEach(p => this.checkTarget(p, true, t));
        return { k: 'assign', targets: parts, value, line: t.line };
      }
      const op = this.peek();
      if (op.t === 'op' && AUG_OPS.has(op.v)) {
        this.checkTarget(e, false, t);
        this.next();
        return { k: 'aug', op: op.v.slice(0, -1), target: e, value: this.expr(), line: t.line };
      }
      return { k: 'expr', e, line: t.line };
    }

    checkTarget(e, allowTuple, tok) {
      if (e.k === 'name' || e.k === 'index' || e.k === 'attr') return;
      if (allowTuple && e.k === 'tuple' && e.items.every(x => x.k === 'name' || x.k === 'index' || x.k === 'attr')) return;
      if (e.k === 'cmp' || e.k === 'call') throw this.err('слева от = должно быть имя переменной (для сравнения используйте ==)', tok);
      throw this.err('слева от = должно быть имя переменной', tok);
    }

    block(kw) {
      if (!this.isOp(':')) {
        const t = this.peek();
        if (t.t === 'nl' || t.t === 'eof') throw this.err('в конце строки с ' + kw + ' нужно двоеточие «:»');
        throw this.err('ожидалось двоеточие «:» после ' + kw);
      }
      const colon = this.next();
      if (this.peek().t === 'nl') {
        this.next();
        if (this.peek().t !== 'indent') {
          throw this.err('после строки с двоеточием нужен блок с отступом (4 пробела)', this.peek().t === 'eof' ? colon : this.peek());
        }
        this.next();
        const body = [];
        while (this.peek().t !== 'dedent' && this.peek().t !== 'eof') body.push(...this.stmt());
        if (this.peek().t === 'dedent') this.next();
        return body;
      }
      if (this.peek().t === 'eof') throw this.err('после двоеточия нужен блок команд', colon);
      return this.simpleLine();
    }

    cond(kw) {
      if (this.isOp(':')) throw this.err('после ' + kw + ' нужно условие');
      const e = this.expr();
      if (this.isOp('=')) throw this.err('для сравнения используйте ==, а не =');
      return e;
    }

    ifStmt() {
      const t = this.next();
      const branches = [{ cond: this.cond('if'), line: t.line }];
      branches[0].body = this.block('if');
      while (this.isKw('elif')) {
        const et = this.next();
        const b = { cond: this.cond('elif'), line: et.line };
        b.body = this.block('elif');
        branches.push(b);
      }
      let orelse = null;
      if (this.isKw('else')) {
        this.next();
        if (!this.isOp(':')) {
          if (this.isKw('if')) throw this.err('вместо «else if» в Python пишут elif');
          if (this.peek().t !== 'nl') throw this.err('после else условие не пишут — используйте elif или просто else:');
        }
        orelse = this.block('else');
      }
      return { k: 'if', branches, orelse, line: t.line };
    }

    whileStmt() {
      const t = this.next();
      const cond = this.cond('while');
      this.loops++;
      const body = this.block('while');
      this.loops--;
      return { k: 'while', cond, body, orelse: this.loopElse(), line: t.line };
    }

    // Переменные цикла: for i in ... или for x, y in ... (в цикле и в генераторе списка)
    forTarget() {
      const names = [];
      for (;;) {
        const v = this.peek();
        if (v.t !== 'name' || KEYWORDS.has(v.v)) throw this.err('после for нужно имя переменной: for i in range(5):');
        this.next();
        names.push(v.v);
        if (!this.isOp(',')) break;
        this.next();
      }
      if (!this.isKw('in')) throw this.err('в цикле for нужно слово in: for ' + names.join(', ') + ' in range(...):');
      this.next();
      if (this.isOp(':')) throw this.err('после in нужно указать, по чему идёт цикл, например range(5)');
      return names;
    }

    forStmt() {
      const t = this.next();
      const names = this.forTarget();
      const iter = this.expr();
      this.loops++;
      const body = this.block('for');
      this.loops--;
      return { k: 'for', target: names[0], targets: names.length > 1 ? names : null, iter, body, orelse: this.loopElse(), line: t.line };
    }

    // else после цикла: выполняется, если цикл закончился сам, без break
    loopElse() {
      if (!this.isKw('else')) return null;
      this.next();
      return this.block('else');
    }

    defStmt() {
      const t = this.next();
      const n = this.peek();
      if (n.t !== 'name' || KEYWORDS.has(n.v)) throw this.err('после def нужно имя функции: def hello():');
      this.next();
      if (!this.isOp('(')) throw this.err('после имени функции нужны скобки: def ' + n.v + '():');
      const open = this.next();
      const params = [];
      while (!this.isOp(')')) {
        const p = this.peek();
        if (p.t !== 'name' || KEYWORDS.has(p.v)) throw this.err('в скобках после def перечисляют имена параметров через запятую');
        this.next();
        if (params.some(x => x.name === p.v)) throw this.err('параметр ' + p.v + ' повторяется', p);
        let def = null;
        if (this.isOp('=')) { this.next(); def = this.expr(); }
        else if (params.some(x => x.def)) throw this.err('параметры без значения по умолчанию пишутся раньше параметров со значением', p);
        params.push({ name: p.v, def });
        if (!this.isOp(',')) break;
        this.next();
      }
      this.expectOp(')', 'не хватает закрывающей скобки «)» (открыта в строке ' + open.line + ')');
      const loops = this.loops;
      this.loops = 0;
      this.funcs++;
      const body = this.block('def');
      this.funcs--;
      this.loops = loops;
      const globals = new Set(), locals = new Set(params.map(x => x.name));
      collectNames(body, locals, globals);
      for (const g of globals) {
        if (params.some(x => x.name === g)) throw new PyError('имя ' + g + ' — параметр функции, его нельзя объявить global', t.line);
        locals.delete(g);
      }
      return { k: 'def', name: n.v, params, body, locals, globals, line: t.line };
    }

    // class Имя: или class Имя(Родитель):
    classStmt() {
      const t = this.next();
      const n = this.peek();
      if (n.t !== 'name' || KEYWORDS.has(n.v)) throw this.err('после class нужно имя класса: class Dog:');
      this.next();
      let base = null;
      if (this.isOp('(')) {
        const open = this.next();
        if (!this.isOp(')')) base = this.expr();
        this.expectOp(')', 'не хватает закрывающей скобки «)» (открыта в строке ' + open.line + ')');
      }
      const loops = this.loops, funcs = this.funcs;
      this.loops = 0; this.funcs = 0;
      const body = this.block('class');
      this.loops = loops; this.funcs = funcs;
      return { k: 'class', name: n.v, base, body, line: t.line };
    }

    // try: … except Тип as e: … else: … finally: …
    tryStmt() {
      const t = this.next();
      const body = this.block('try');
      const handlers = [];
      while (this.isKw('except')) {
        const et = this.next();
        let types = null, as = null;
        if (!this.isOp(':')) {
          types = this.expr();
          if (this.isKw('as')) {
            this.next();
            const a = this.peek();
            if (a.t !== 'name' || KEYWORDS.has(a.v)) throw this.err('после as нужно имя переменной: except ValueError as e:');
            as = this.next().v;
          }
        }
        if (handlers.some(h => !h.types)) throw this.err('except без типа ошибки должен быть последним', et);
        handlers.push({ types, as, body: this.block('except'), line: et.line });
      }
      let orelse = null, fin = null;
      if (handlers.length && this.isKw('else')) { this.next(); orelse = this.block('else'); }
      if (this.isKw('finally')) { this.next(); fin = this.block('finally'); }
      if (!handlers.length && !fin) throw this.err('после блока try нужен except или finally', t);
      return { k: 'try', body, handlers, orelse, fin, line: t.line };
    }

    // with open("файл.txt") as f:
    withStmt() {
      const t = this.next();
      const e = this.expr();
      let as = null;
      if (this.isKw('as')) {
        this.next();
        const a = this.peek();
        if (a.t !== 'name' || KEYWORDS.has(a.v)) throw this.err('после as нужно имя переменной: with open("a.txt") as f:');
        as = this.next().v;
      }
      return { k: 'with', e, as, body: this.block('with'), line: t.line };
    }

    // остальные части генератора: [x for a in A for b in B if условие …]
    moreGens(first) {
      const gens = [first];
      for (;;) {
        if (this.isKw('if')) {
          this.next();
          const c = this.orTest();
          const g = gens[gens.length - 1];
          g.cond = g.cond ? { k: 'and', a: g.cond, b: c, line: c.line } : c;
          continue;
        }
        if (this.isKw('for')) {
          this.next();
          const names = this.forTarget();
          gens.push({ names, iter: this.orTest(), cond: null });
          continue;
        }
        return gens;
      }
    }

    // ---- выражения
    exprList() {
      const e = this.expr();
      if (!this.isOp(',')) return e;
      const items = [e];
      while (this.isOp(',')) {
        this.next();
        const t = this.peek();
        if (t.t === 'nl' || t.t === 'eof' || (t.t === 'op' && (t.v === '=' || t.v === ')'))) break;
        items.push(this.expr());
      }
      return { k: 'tuple', items, line: e.line };
    }

    expr() {
      if (this.isKw('lambda')) {
        const t = this.next();
        const params = [];
        while (!this.isOp(':')) {
          const p = this.peek();
          if (p.t !== 'name' || KEYWORDS.has(p.v)) throw this.err('после lambda перечисляют параметры: lambda x: x * 2');
          params.push(this.next().v);
          if (!this.isOp(',')) break;
          this.next();
        }
        this.expectOp(':', 'после параметров lambda нужно двоеточие: lambda x: x * 2');
        return { k: 'lambda', params, body: this.expr(), line: t.line };
      }
      const a = this.orTest();
      if (this.isKw('if')) {
        this.next();
        const c = this.orTest();
        if (!this.isKw('else')) throw this.err('в выражении «a if условие else b» не хватает else');
        this.next();
        return { k: 'ifexp', c, a, b: this.expr(), line: a.line };
      }
      return a;
    }

    orTest() {
      let a = this.andTest();
      while (this.isKw('or')) { this.next(); a = { k: 'or', a, b: this.andTest(), line: a.line }; }
      return a;
    }

    andTest() {
      let a = this.notTest();
      while (this.isKw('and')) { this.next(); a = { k: 'and', a, b: this.notTest(), line: a.line }; }
      return a;
    }

    notTest() {
      if (this.isKw('not')) { const t = this.next(); return { k: 'not', e: this.notTest(), line: t.line }; }
      return this.comparison();
    }

    bitOr() {
      let a = this.bitXor();
      while (this.isOp('|')) { this.next(); a = { k: 'bin', op: '|', a, b: this.bitXor(), line: a.line }; }
      return a;
    }
    bitXor() {
      let a = this.bitAnd();
      while (this.isOp('^')) { this.next(); a = { k: 'bin', op: '^', a, b: this.bitAnd(), line: a.line }; }
      return a;
    }
    bitAnd() {
      let a = this.shift();
      while (this.isOp('&')) { this.next(); a = { k: 'bin', op: '&', a, b: this.shift(), line: a.line }; }
      return a;
    }
    // сдвиги битов: x << 1 (умножить на 2), x >> 1 (разделить на 2)
    shift() {
      let a = this.arith();
      while (this.isOp('<<') || this.isOp('>>')) { const op = this.next().v; a = { k: 'bin', op, a, b: this.arith(), line: a.line }; }
      return a;
    }

    comparison() {
      const first = this.bitOr();
      const ops = [], rest = [];
      for (;;) {
        const t = this.peek();
        let op = null;
        if (t.t === 'op' && CMP_OPS.has(t.v)) { op = t.v; this.next(); }
        else if (t.t === 'name' && t.v === 'in') { op = 'in'; this.next(); }
        else if (t.t === 'name' && t.v === 'not' && this.peek(1).t === 'name' && this.peek(1).v === 'in') { op = 'not in'; this.next(); this.next(); }
        else if (t.t === 'name' && t.v === 'is') {
          this.next();
          if (this.isKw('not')) { this.next(); op = '!='; } else op = '==';
        } else break;
        ops.push(op);
        rest.push(this.bitOr());
      }
      return ops.length ? { k: 'cmp', first, ops, rest, line: first.line } : first;
    }

    arith() {
      let a = this.term();
      while (this.isOp('+') || this.isOp('-')) { const op = this.next().v; a = { k: 'bin', op, a, b: this.term(), line: a.line }; }
      return a;
    }

    term() {
      let a = this.factor();
      while (this.isOp('*') || this.isOp('/') || this.isOp('//') || this.isOp('%')) {
        const op = this.next().v;
        a = { k: 'bin', op, a, b: this.factor(), line: a.line };
      }
      return a;
    }

    factor() {
      if (this.isOp('-') || this.isOp('+')) {
        const t = this.next();
        return { k: t.v === '-' ? 'neg' : 'pos', e: this.factor(), line: t.line };
      }
      return this.power();
    }

    power() {
      const a = this.postfix();
      if (this.isOp('**')) { this.next(); return { k: 'bin', op: '**', a, b: this.factor(), line: a.line }; }
      return a;
    }

    postfix() {
      let e = this.atom();
      for (;;) {
        if (this.isOp('(')) {
          const open = this.next();
          const args = [], kw = [];
          while (!this.isOp(')')) {
            if (this.peek().t === 'name' && this.peek(1).t === 'op' && this.peek(1).v === '=') {
              const n = this.next().v; this.next();
              kw.push([n, this.expr()]);
            } else {
              if (kw.length) throw this.err('обычные аргументы пишутся до именованных (sep=, end=)');
              // print(*a) — элементы списка передаются как отдельные аргументы
              if (this.isOp('*')) { const st = this.next(); args.push({ k: 'star', e: this.expr(), line: st.line }); }
              else {
                const a = this.expr();
                // генераторное выражение: sum(x * x for x in a) — считаем его списком
                if (this.isKw('for') && !args.length) {
                  this.next();
                  const names = this.forTarget();
                  const iter = this.orTest();
                  const gens = this.moreGens({ names, iter, cond: null });
                  if (!this.isOp(')')) throw this.err('генераторное выражение должно быть единственным аргументом: sum(x for x in a)');
                  args.push({ k: 'listcomp', elt: a, gens, line: a.line });
                } else args.push(a);
              }
            }
            if (this.isOp('=')) throw this.err('для сравнения используйте ==, а не =');
            if (!this.isOp(',')) break;
            this.next();
          }
          this.expectOp(')', 'не хватает закрывающей скобки «)» (открыта в строке ' + open.line + ')');
          e = { k: 'call', fn: e, args, kw, line: e.line };
        } else if (this.isOp('[')) {
          this.next();
          let idx;
          const part = () => (this.isOp(':') || this.isOp(']') ? null : this.expr());
          const a = part();
          if (this.isOp(':')) {
            this.next();
            const b = part();
            let c = null;
            if (this.isOp(':')) { this.next(); c = part(); }
            idx = { k: 'slice', a, b, c };
          } else {
            if (!a) throw this.err('внутри [] нужен индекс');
            idx = a;
          }
          this.expectOp(']', 'не хватает закрывающей скобки «]»');
          e = { k: 'index', obj: e, idx, line: e.line };
        } else if (this.isOp('.')) {
          this.next();
          const n = this.peek();
          if (n.t !== 'name') throw this.err('после точки нужно имя метода');
          this.next();
          e = { k: 'attr', obj: e, name: n.v, line: e.line };
        } else return e;
      }
    }

    atom() {
      const t = this.peek();
      if (t.t === 'num') { this.next(); return { k: 'num', v: t.v, f: t.f, line: t.line }; }
      if (t.t === 'str' || t.t === 'fstr') {
        const parts = [];
        while (this.peek().t === 'str' || this.peek().t === 'fstr') {
          const s = this.next();
          if (s.t === 'str') parts.push(s.v);
          else parts.push(...parseFString(s.v, s.line));
        }
        if (parts.every(p => typeof p === 'string')) return { k: 'str', v: parts.join(''), line: t.line };
        return { k: 'fstr', parts, line: t.line };
      }
      if (t.t === 'name') {
        this.next();
        if (t.v === 'True') return { k: 'const', v: true, line: t.line };
        if (t.v === 'False') return { k: 'const', v: false, line: t.line };
        if (t.v === 'None') return { k: 'const', v: null, line: t.line };
        if (KEYWORDS.has(t.v) || UNSUPPORTED.has(t.v)) throw this.err('неожиданное слово «' + t.v + '» — проверьте запись выражения', t);
        return { k: 'name', v: t.v, line: t.line };
      }
      if (t.t === 'op' && t.v === '(') {
        this.next();
        if (this.isOp(')')) { this.next(); return { k: 'tuple', items: [], line: t.line }; }
        const e = this.expr();
        if (this.isOp('=')) throw this.err('для сравнения используйте ==, а не =');
        if (this.isOp(',')) {
          const items = [e];
          while (this.isOp(',')) { this.next(); if (this.isOp(')')) break; items.push(this.expr()); }
          this.expectOp(')', 'не хватает закрывающей скобки «)» (открыта в строке ' + t.line + ')');
          return { k: 'tuple', items, line: t.line };
        }
        this.expectOp(')', 'не хватает закрывающей скобки «)» (открыта в строке ' + t.line + ')');
        return e;
      }
      if (t.t === 'op' && t.v === '[') {
        this.next();
        const items = [];
        while (!this.isOp(']')) {
          items.push(this.expr());
          // генератор списка: [x * 2 for x in range(5) if x > 1]
          if (items.length === 1 && this.isKw('for')) {
            this.next();
            const names = this.forTarget();
            const iter = this.orTest();
            const gens = this.moreGens({ names, iter, cond: null });
            this.expectOp(']', 'не хватает закрывающей скобки «]» в генераторе списка');
            return { k: 'listcomp', elt: items[0], gens, line: t.line };
          }
          if (!this.isOp(',')) break;
          this.next();
        }
        this.expectOp(']', 'не хватает закрывающей скобки «]»');
        return { k: 'list', items, line: t.line };
      }
      if (t.t === 'op' && t.v === '{') {
        this.next();
        const close = () => this.expectOp('}', 'не хватает закрывающей скобки «}» (открыта в строке ' + t.line + ')');
        if (this.isOp('}')) { this.next(); return { k: 'dict', items: [], line: t.line }; }
        const first = this.expr();
        const comp = (kind, key, val) => {
          this.next();
          const names = this.forTarget();
          const iter = this.orTest();
          const gens = this.moreGens({ names, iter, cond: null });
          close();
          return { k: kind, key, elt: val, gens, line: t.line };
        };
        if (this.isOp(':')) {
          this.next();
          const v = this.expr();
          if (this.isKw('for')) return comp('dictcomp', first, v);
          const items = [[first, v]];
          while (this.isOp(',')) {
            this.next();
            if (this.isOp('}')) break;
            const k = this.expr();
            this.expectOp(':', 'в словаре после ключа нужно двоеточие: {"ключ": значение}');
            items.push([k, this.expr()]);
          }
          close();
          return { k: 'dict', items, line: t.line };
        }
        if (this.isKw('for')) return comp('setcomp', null, first);
        const items = [first];
        while (this.isOp(',')) { this.next(); if (this.isOp('}')) break; items.push(this.expr()); }
        close();
        return { k: 'set', items, line: t.line };
      }
      if (t.t === 'nl' || t.t === 'eof') throw this.err('строка оборвалась — не хватает части выражения');
      if (t.t === 'indent' || t.t === 'dedent') throw this.err('неверный отступ');
      if (t.t === 'op' && t.v === '=') throw this.err('лишний знак = (для сравнения используйте ==)');
      throw this.err('неожиданный символ «' + t.v + '»');
    }
  }

  // Какие имена функция присваивает (они локальные) и какие объявлены global
  function collectNames(body, locals, globals) {
    const target = e => {
      if (e.k === 'name') locals.add(e.v);
      else if (e.k === 'tuple') e.items.forEach(target);
    };
    for (const s of body) {
      switch (s.k) {
        case 'assign': s.targets.forEach(target); break;
        case 'aug': target(s.target); break;
        case 'for': (s.targets || [s.target]).forEach(n => locals.add(n)); collectNames(s.body, locals, globals); if (s.orelse) collectNames(s.orelse, locals, globals); break;
        case 'while': collectNames(s.body, locals, globals); if (s.orelse) collectNames(s.orelse, locals, globals); break;
        case 'if': s.branches.forEach(b => collectNames(b.body, locals, globals)); if (s.orelse) collectNames(s.orelse, locals, globals); break;
        case 'def': locals.add(s.name); break;
        case 'class': locals.add(s.name); break;
        case 'try':
          collectNames(s.body, locals, globals);
          s.handlers.forEach(hd => { if (hd.as) locals.add(hd.as); collectNames(hd.body, locals, globals); });
          if (s.orelse) collectNames(s.orelse, locals, globals);
          if (s.fin) collectNames(s.fin, locals, globals);
          break;
        case 'with': if (s.as) locals.add(s.as); collectNames(s.body, locals, globals); break;
        case 'global': s.names.forEach(n => globals.add(n)); break;
        case 'import': s.mods.forEach(([m, a]) => locals.add(a || m)); break;
        case 'from': if (s.names !== '*') s.names.forEach(([m, a]) => locals.add(a || m)); break;
      }
    }
  }

  function parseFString(s, line) {
    const parts = [];
    let buf = '', i = 0;
    while (i < s.length) {
      if (s[i] === '{' && s[i + 1] === '{') { buf += '{'; i += 2; continue; }
      if (s[i] === '}' && s[i + 1] === '}') { buf += '}'; i += 2; continue; }
      if (s[i] === '{') {
        let depth = 1, j = i + 1, colon = -1;
        while (j < s.length && depth) {
          if (s[j] === '{' || s[j] === '(' || s[j] === '[') depth++;
          else if (s[j] === '}' || s[j] === ')' || s[j] === ']') depth--;
          else if (s[j] === ':' && depth === 1) colon = j;
          if (depth) j++;
        }
        if (depth) throw new PyError('в f-строке не закрыта фигурная скобка {', line);
        const src = s.slice(i + 1, colon > -1 ? colon : j);
        const spec = colon > -1 ? s.slice(colon + 1, j) : '';
        if (buf) { parts.push(buf); buf = ''; }
        const p = new Parser(tokenize(src, line));
        const e = p.expr();
        parts.push({ e, spec });
        i = j + 1;
        continue;
      }
      buf += s[i++];
    }
    if (buf) parts.push(buf);
    return parts;
  }

  function parse(code) {
    return new Parser(tokenize(code)).file();
  }

  // ---------------------------------------------------------------- выполнение
  function makeCtx(opts) {
    opts = opts || {};
    const ctx = {
      vars: Object.create(null),
      builtins: Object.create(null),
      out: [],
      inputs: (opts.inputs || []).map(String),
      inputIdx: 0,
      steps: 0,
      maxSteps: opts.maxSteps || 10000,
      line: null,
      snap: opts.snap !== false,
      frame: null,      // текущий вызов функции: { def, depth }
      depth: 0,
      trace: opts.trace ? [] : null,
      files: Object.assign(Object.create(null), opts.files || {}),   // «диск» для open(): имя → текст
      curExc: null
    };
    ctx.globals = ctx.vars;
    Object.assign(ctx.builtins, BUILTINS);
    ctx.builtins.__name__ = '__main__';
    const user = opts.builtins || {};
    for (const name of Object.keys(user)) ctx.builtins[name] = wrapJS(name, user[name]);
    if (opts.vars) for (const k of Object.keys(opts.vars)) ctx.vars[k] = fromJS(opts.vars[k]);
    return ctx;
  }

  function wrapJS(name, fn) {
    return new PyFunc(name, (args, kw, ctx) => {
      if (Object.keys(kw).length) throw new PyError('функция ' + name + '() не принимает именованных аргументов', ctx.line);
      let r;
      try { r = fn.apply(null, args.map(toJS)); }
      catch (e) { throw e instanceof PyError ? e : new PyError(e.message, ctx.line); }
      return fromJS(r);
    });
  }

  // Снимок переменных: глобальные, а внутри функции поверх них — локальные. Функции не показываем.
  function snapshot(ctx) {
    const o = {};
    const add = scope => { for (const k of Object.keys(scope)) if (!(scope[k] instanceof PyFunc)) o[k] = repr(scope[k]); };
    add(ctx.globals);
    if (ctx.vars !== ctx.globals) add(ctx.vars);
    return o;
  }

  function step(ctx, line) {
    if (++ctx.steps > ctx.maxSteps) {
      const e = new PyError('программа сделала больше ' + ctx.maxSteps + ' шагов — возможно, бесконечный цикл. Проверьте, меняется ли переменная в условии while', line);
      e.fatal = true;
      throw e;
    }
    const st = ctx.snap ? { line, vars: snapshot(ctx), out: ctx.out.join('') } : { line };
    if (ctx.trace) ctx.trace.push(st);
    return st;
  }

  function fail(ctx, msg, type) { return new PyError(msg, ctx.line, type); }

  function lookup(name, ctx, asFn) {
    if (name in ctx.vars) return ctx.vars[name];
    const fr = ctx.frame;
    if (fr && fr.def.locals.has(name)) {
      throw fail(ctx, 'переменная ' + name + ' используется в функции ' + fr.def.name + '() раньше, чем получила значение. ' +
        'Внутри функции она локальная, потому что ей присваивается значение. Чтобы менять глобальную переменную, напишите в начале функции: global ' + name);
    }
    if (name in ctx.globals) return ctx.globals[name];
    if (name in ctx.builtins) return ctx.builtins[name];
    const low = name.toLowerCase();
    if (low === 'true' || low === 'false' || low === 'none') {
      throw fail(ctx, 'пишите ' + low.charAt(0).toUpperCase() + low.slice(1) + ' с большой буквы');
    }
    const similar = Object.keys(ctx.builtins).find(b => b.toLowerCase() === low);
    if (similar) throw fail(ctx, (asFn ? 'функция ' : 'имя ') + name + ' не определено — может быть, ' + similar + '? Регистр букв важен');
    throw fail(ctx, asFn ? 'функция ' + name + ' не определена' : 'переменная ' + name + ' не определена');
  }

  function binop(op, a, b, ctx) {
    const ta = typeName(a), tb = typeName(b);
    const bad = () => {
      if (op === '+' && ((ta === 'str' && isNum(b)) || (isNum(a) && tb === 'str'))) {
        return fail(ctx, 'нельзя сложить ' + ta + ' и ' + tb + ' — строку и число не складывают. Используйте str() или int()');
      }
      return fail(ctx, 'операция ' + op + ' не работает для ' + ta + ' и ' + tb);
    };
    if (a instanceof PySet && b instanceof PySet && '|&-^'.includes(op)) {
      const r = new PySet();
      const inB = k => b.m.has(k), inA = k => a.m.has(k);
      if (op === '|') { a.m.forEach((v, k) => r.m.set(k, v)); b.m.forEach((v, k) => r.m.set(k, v)); }
      if (op === '&') a.m.forEach((v, k) => { if (inB(k)) r.m.set(k, v); });
      if (op === '-') a.m.forEach((v, k) => { if (!inB(k)) r.m.set(k, v); });
      if (op === '^') { a.m.forEach((v, k) => { if (!inB(k)) r.m.set(k, v); }); b.m.forEach((v, k) => { if (!inA(k)) r.m.set(k, v); }); }
      return r;
    }
    if (op === '<<' || op === '>>') {
      if (!isIntLike(a) || !isIntLike(b) || +b < 0) throw fail(ctx, 'сдвиг ' + op + ' работает с целыми числами (сдвиг не отрицательный)');
      return op === '<<' ? +a * 2 ** +b : Math.floor(+a / 2 ** +b);
    }
    if ('|&^'.includes(op)) {
      if (!isIntLike(a) || !isIntLike(b)) throw fail(ctx, 'операция ' + op + ' работает с целыми числами и множествами, а не с ' + ta + ' и ' + tb);
      return op === '|' ? (+a | +b) : op === '&' ? (+a & +b) : (+a ^ +b);
    }
    if (a && a.pyOp) { const r = a.pyOp(op, b, ctx); if (r !== undefined) return r; }
    if (op === '+') {
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
      if (a instanceof PyTuple && b instanceof PyTuple) return new PyTuple(a.items.concat(b.items));
      if (!isNum(a) || !isNum(b)) throw bad();
      return mkNum(numVal(a) + numVal(b), isFloat(a) || isFloat(b));
    }
    if (op === '*') {
      if (typeof a === 'string' && isIntLike(b)) return a.repeat(Math.max(0, +b));
      if (isIntLike(a) && typeof b === 'string') return b.repeat(Math.max(0, +a));
      if (Array.isArray(a) && isIntLike(b)) { let r = []; for (let i = 0; i < b; i++) r = r.concat(a); return r; }
      if (a instanceof PyTuple && isIntLike(b)) { let r = []; for (let i = 0; i < b; i++) r = r.concat(a.items); return new PyTuple(r); }
    }
    if (!isNum(a) || !isNum(b)) throw bad();
    const x = numVal(a), y = numVal(b), f = isFloat(a) || isFloat(b);
    switch (op) {
      case '-': return mkNum(x - y, f);
      case '*': return mkNum(x * y, f);
      case '/':
        if (y === 0) throw fail(ctx, 'деление на ноль', 'ZeroDivisionError');
        return new PyFloat(x / y);
      case '//':
        if (y === 0) throw fail(ctx, 'деление на ноль');
        return mkNum(Math.floor(x / y), f);
      case '%':
        if (y === 0) throw fail(ctx, 'деление на ноль (остаток от деления на 0)');
        return mkNum(x - y * Math.floor(x / y), f);
      case '**':
        if (x === 0 && y < 0) throw fail(ctx, 'ноль нельзя возводить в отрицательную степень');
        if (!f && y >= 0) return Math.pow(x, y);
        return new PyFloat(Math.pow(x, y));
    }
    throw bad();
  }

  function contains(c, x, ctx) {
    if (typeof c === 'string') {
      if (typeof x !== 'string') throw fail(ctx, 'в строке можно искать только строку, а не ' + typeName(x));
      return c.includes(x);
    }
    if (Array.isArray(c)) return c.some(v => pyEq(v, x));
    if (c instanceof PyTuple) return c.items.some(v => pyEq(v, x));
    if (c instanceof PyDict || c instanceof PySet) return c.m.has(keyOf(x, ctx));
    if (c instanceof PyRange) {
      if (!isNum(x) || !Number.isInteger(numVal(x))) return false;
      const v = numVal(x), r = c;
      const inside = r.step > 0 ? v >= r.start && v < r.stop : v <= r.start && v > r.stop;
      return inside && (v - r.start) % r.step === 0;
    }
    throw fail(ctx, 'оператор in не работает для ' + typeName(c));
  }

  function compare(op, a, b, ctx) {
    switch (op) {
      case '==': return pyEq(a, b);
      case '!=': return !pyEq(a, b);
      case 'in': return contains(b, a, ctx);
      case 'not in': return !contains(b, a, ctx);
    }
    let x, y;
    const seqA = Array.isArray(a) ? a : a instanceof PyTuple ? a.items : null, seqB = Array.isArray(b) ? b : b instanceof PyTuple ? b.items : null;
    if (seqA && seqB && Array.isArray(a) === Array.isArray(b)) {
      for (let i = 0; i < Math.min(seqA.length, seqB.length); i++) {
        if (pyEq(seqA[i], seqB[i])) continue;
        return compare(op.replace('=', ''), seqA[i], seqB[i], ctx);
      }
      x = seqA.length; y = seqB.length;
    } else if (a instanceof PySet && b instanceof PySet && (op === '<=' || op === '>=')) {
      const [p, q] = op === '<=' ? [a, b] : [b, a];
      return Array.from(p.m.keys()).every(k => q.m.has(k));
    } else if (a && a.pyCmp && typeName(a) === typeName(b)) { x = a.pyCmp(); y = b.pyCmp(); }
    else if (isNum(a) && isNum(b)) { x = numVal(a); y = numVal(b); }
    else if (typeof a === 'string' && typeof b === 'string') { x = a; y = b; }
    else {
      const ta = typeName(a), tb = typeName(b);
      let msg = 'нельзя сравнить ' + ta + ' и ' + tb + ' с помощью ' + op;
      if ((ta === 'str' && isNum(b)) || (isNum(a) && tb === 'str')) msg += ' — возможно, забыли int(input())';
      throw fail(ctx, msg);
    }
    switch (op) {
      case '<': return x < y;
      case '>': return x > y;
      case '<=': return x <= y;
      case '>=': return x >= y;
    }
  }

  function seqOf(v, ctx, forLoop) {
    if (typeof v === 'string') return Array.from(v);
    if (Array.isArray(v)) return v;
    if (v instanceof PyTuple) return v.items;
    if (v instanceof PyRange) return v;
    if (v instanceof PyDict) return Array.from(v.m.values()).map(e => e[0]);
    if (v instanceof PySet) return Array.from(v.m.values());
    if (v && v.pyIter) return v.pyIter(ctx);
    let msg = 'по объекту типа ' + typeName(v) + ' нельзя пройти циклом';
    if (forLoop && isNum(v)) msg += ' — может быть, нужно range(' + repr(v) + ')?';
    throw fail(ctx, msg);
  }

  function toIndex(i, len, ctx) {
    if (!isIntLike(i)) throw fail(ctx, 'индекс должен быть целым числом, а не ' + typeName(i));
    let n = +i;
    if (n < 0) n += len;
    if (n < 0 || n >= len) throw fail(ctx, 'индекс ' + i + ' вне диапазона (длина ' + len + ')', 'IndexError');
    return n;
  }

  function sliceIdx(len, a, b, c, ctx) {
    const step = c === null ? 1 : +c;
    if (step === 0) throw fail(ctx, 'шаг среза не может быть 0');
    let start, stop;
    if (step > 0) {
      start = a === null ? 0 : a < 0 ? Math.max(0, len + a) : Math.min(a, len);
      stop = b === null ? len : b < 0 ? Math.max(0, len + b) : Math.min(b, len);
    } else {
      start = a === null ? len - 1 : a < 0 ? Math.max(-1, len + a) : Math.min(a, len - 1);
      stop = b === null ? -1 : b < 0 ? Math.max(-1, len + b) : Math.min(b, len - 1);
    }
    const r = [];
    for (let i = start; step > 0 ? i < stop : i > stop; i += step) r.push(i);
    return r;
  }

  function dictGet(d, k, ctx) {
    const e = d.m.get(keyOf(k, ctx));
    if (!e) throw fail(ctx, 'в словаре нет ключа ' + repr(k), 'KeyError');
    return e[1];
  }
  function getIndex(obj, idxNode, ctx) {
    let items, kind;
    if (obj instanceof PyDict) {
      if (idxNode.k === 'slice') throw fail(ctx, 'у словаря нет срезов — обращайтесь по ключу: d["ключ"]');
      return dictGet(obj, evaluate(idxNode, ctx), ctx);
    }
    if (typeof obj === 'string') { items = Array.from(obj); kind = 'str'; }
    else if (Array.isArray(obj)) { items = obj; kind = 'list'; }
    else if (obj instanceof PyTuple) { items = obj.items; kind = 'tuple'; }
    else if (obj instanceof PyRange) { items = Array.from(obj); kind = 'list'; }
    else throw fail(ctx, 'у объекта типа ' + typeName(obj) + ' нельзя взять элемент по индексу');
    if (idxNode.k === 'slice') {
      const ev = n => {
        if (!n) return null;
        const v = evaluate(n, ctx);
        if (!isIntLike(v)) throw fail(ctx, 'границы среза должны быть целыми числами');
        return +v;
      };
      const r = sliceIdx(items.length, ev(idxNode.a), ev(idxNode.b), ev(idxNode.c), ctx).map(i => items[i]);
      return kind === 'str' ? r.join('') : kind === 'tuple' ? new PyTuple(r) : r;
    }
    return items[toIndex(evaluate(idxNode, ctx), items.length, ctx)];
  }

  function setVar(name, v, ctx) {
    if (ctx.frame && ctx.frame.def.globals.has(name)) ctx.globals[name] = v;
    else ctx.vars[name] = v;
  }

  // переменная цикла: одна (for i in ...) или несколько (for x, y in ...)
  const forTuple = names => ({ k: 'tuple', items: names.map(v => ({ k: 'name', v })) });
  function setFor(s, v, ctx) {
    if (s.targets) assign(forTuple(s.targets), v, ctx);
    else setVar(s.target, v, ctx);
  }

  function assign(t, v, ctx) {
    if (t.k === 'name') { setVar(t.v, v, ctx); return; }
    if (t.k === 'attr') { setAttr(evaluate(t.obj, ctx), t.name, v, ctx); return; }
    if (t.k === 'index') {
      const obj = evaluate(t.obj, ctx);
      if (obj instanceof PyDict) { const k = evaluate(t.idx, ctx); obj.m.set(keyOf(k, ctx), [k, v]); return; }
      if (obj instanceof PyTuple) throw fail(ctx, 'кортеж (tuple) нельзя изменить — он неизменяемый. Нужен изменяемый — используйте список');
      if (typeof obj === 'string') throw fail(ctx, 'строку нельзя изменить по индексу — она неизменяемая. Соберите новую строку: s = s[:i] + "x" + s[i + 1:]');
      if (!Array.isArray(obj)) throw fail(ctx, 'менять элементы можно только у списка и словаря, а не у ' + typeName(obj));
      if (t.idx.k === 'slice') throw fail(ctx, 'присваивание срезу не поддерживается');
      obj[toIndex(evaluate(t.idx, ctx), obj.length, ctx)] = v;
      return;
    }
    if (t.k === 'tuple') {
      const items = Array.from(seqOf(v, ctx));
      if (items.length !== t.items.length) {
        throw fail(ctx, 'количество переменных (' + t.items.length + ') не совпадает с количеством значений (' + items.length + ')');
      }
      t.items.forEach((x, i) => assign(x, items[i], ctx));
    }
  }

  function formatSpec(v, spec, ctx) {
    if (!spec) return str(v, ctx);
    const m = /^(?:(.)?([<>^]))?([+-])?(0)?(\d+)?(,)?(?:\.(\d+))?([fdse%gxXbo])?$/.exec(spec);
    if (!m) throw fail(ctx, 'непонятный формат «' + spec + '» — например: {x:.2f}, {x:>8}, {x:,}', 'ValueError');
    let [, fill, align, sign, zero, width, comma, prec, type] = m;
    let s, numeric = isNum(v);
    if (type === 'g') {
      // общий формат: значащие цифры без лишних нулей — f"{18.0:g}" → 18
      if (!numeric) throw fail(ctx, 'формат g работает только с числами', 'ValueError');
      s = String(Number(numVal(v).toPrecision(prec === undefined ? 6 : Math.max(1, +prec))));
    } else if (type === 'f' || type === '%' || (prec !== undefined && numeric && type !== 's')) {
      if (!numeric) throw fail(ctx, 'формат .' + (prec || 6) + 'f работает только с числами', 'ValueError');
      let x = numVal(v) * (type === '%' ? 100 : 1);
      s = x.toFixed(prec === undefined ? 6 : +prec);
      if (comma) { const [i, f] = s.split('.'); s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f !== undefined ? '.' + f : ''); }
      if (type === '%') s += '%';
    } else if ('xXbo'.includes(type || '_')) {
      // f"{255:02X}" → FF, f"{5:b}" → 101
      if (!isIntLike(v)) throw fail(ctx, 'формат ' + type + ' — только для целых чисел', 'ValueError');
      const base = { x: 16, X: 16, b: 2, o: 8 }[type];
      s = (+v < 0 ? '-' : '') + Math.abs(+v).toString(base);
      if (type === 'X') s = s.toUpperCase();
    } else if (type === 'd') {
      if (!isIntLike(v)) throw fail(ctx, 'формат d — только для целых чисел', 'ValueError');
      s = String(+v);
      if (comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    } else if (type === 'e') {
      s = numVal(v).toExponential(prec === undefined ? 6 : +prec).replace(/e([+-])(\d)$/, 'e$10$2');
    } else {
      s = prec !== undefined && typeof v === 'string' ? v.slice(0, +prec) : str(v, ctx);
      if (comma && isIntLike(v)) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    if (sign === '+' && numeric && numVal(v) >= 0) s = '+' + s;
    const w = width ? +width : 0;
    if (s.length >= w) return s;
    const pad = w - s.length;
    if (zero && !align && numeric) {
      const neg = /^[+-]/.test(s) ? s[0] : '';
      return neg + '0'.repeat(pad) + s.slice(neg.length);
    }
    fill = fill || ' ';
    align = align || (numeric ? '>' : '<');
    if (align === '<') return s + fill.repeat(pad);
    if (align === '>') return fill.repeat(pad) + s;
    return fill.repeat(Math.floor(pad / 2)) + s + fill.repeat(Math.ceil(pad / 2));
  }

  // "Привет, {}! Тебе {0} лет, {name}, {:.2f}".format(...)
  function strFormat(fmt, args, kw, ctx) {
    let auto = 0;
    return fmt.replace(/\{\{|\}\}|\{([^{}]*)\}/g, (m, body) => {
      if (m === '{{') return '{';
      if (m === '}}') return '}';
      const c = body.indexOf(':');
      const field = c < 0 ? body : body.slice(0, c), spec = c < 0 ? '' : body.slice(c + 1);
      let v;
      if (field === '') { if (auto >= args.length) throw fail(ctx, 'format(): не хватает значений для {}', 'IndexError'); v = args[auto++]; }
      else if (/^\d+$/.test(field)) { if (+field >= args.length) throw fail(ctx, 'format(): нет значения номер ' + field, 'IndexError'); v = args[+field]; }
      else { if (!(field in kw)) throw fail(ctx, 'format(): не передано значение ' + field, 'KeyError'); v = kw[field]; }
      return formatSpec(v, spec, ctx);
    });
  }

  function sortList(a, reverse, ctx, key) {
    if (key !== undefined && key !== null && !(key instanceof PyFunc)) throw fail(ctx, 'key= — это функция, например key=len или key=lambda x: x[1]');
    const dec = a.map((v, i) => [key ? key.fn([v], {}, ctx) : v, i, v]);
    // как в Python: сортировка устойчивая, reverse не переставляет равные элементы
    dec.sort((x, y) => {
      const c = compare('<', x[0], y[0], ctx) ? -1 : compare('<', y[0], x[0], ctx) ? 1 : 0;
      return c === 0 ? x[1] - y[1] : reverse ? -c : c;
    });
    dec.forEach((d, i) => { a[i] = d[2]; });
    return a;
  }

  function callMethod(obj, name, args, kw, ctx) {
    const need = n => {
      if (args.length !== n) throw fail(ctx, 'метод ' + name + '() ожидает ' + n + ' аргумент(а)');
    };
    const kws = Object.keys(kw);
    const kwOk = (Array.isArray(obj) && name === 'sort' && kws.every(k => k === 'reverse' || k === 'key')) || (typeof obj === 'string' && name === 'format');
    if (kws.length && !kwOk) throw fail(ctx, 'метод ' + name + '() не принимает именованных аргументов');
    const range = (a, b) => { if (args.length < a || args.length > b) throw fail(ctx, 'метод ' + name + '() ожидает от ' + a + ' до ' + b + ' аргументов'); };
    if (typeof obj === 'string') {
      const padArgs = () => { range(1, 2); if (!isIntLike(args[0])) throw fail(ctx, name + '(): ширина — целое число'); const f = args.length > 1 ? str(args[1]) : ' '; if (f.length !== 1) throw fail(ctx, name + '(): заполнитель — один символ'); return [+args[0], f]; };
      switch (name) {
        case 'format': return strFormat(obj, args, kw, ctx);
        case 'ljust': { const [w, f] = padArgs(); return obj + f.repeat(Math.max(0, w - obj.length)); }
        case 'rjust': { const [w, f] = padArgs(); return f.repeat(Math.max(0, w - obj.length)) + obj; }
        case 'center': { const [w, f] = padArgs(); const p = Math.max(0, w - obj.length); return f.repeat(Math.floor(p / 2)) + obj + f.repeat(Math.ceil(p / 2)); }
        case 'zfill': { need(1); const w = +args[0], neg = /^[+-]/.test(obj) ? obj[0] : ''; return neg + '0'.repeat(Math.max(0, w - obj.length)) + obj.slice(neg.length); }
        case 'index': { need(1); const i = obj.indexOf(str(args[0])); if (i < 0) throw fail(ctx, 'подстрока ' + repr(args[0]) + ' не найдена', 'ValueError'); return i; }
        case 'rfind': need(1); return obj.lastIndexOf(str(args[0]));
        case 'isspace': need(0); return obj.length > 0 && /^\s+$/.test(obj);
        case 'isalnum': need(0); return obj.length > 0 && /^[\p{L}\p{N}]+$/u.test(obj);
        case 'swapcase': need(0); return Array.from(obj).map(c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
        case 'splitlines': need(0); return obj.split(/\r?\n/).filter((x, i, a) => i < a.length - 1 || x !== '');
        case 'upper': need(0); return obj.toUpperCase();
        case 'lower': need(0); return obj.toLowerCase();
        case 'strip': need(0); return obj.trim();
        case 'lstrip': need(0); return obj.replace(/^\s+/, '');
        case 'rstrip': need(0); return obj.replace(/\s+$/, '');
        case 'capitalize': need(0); return obj.charAt(0).toUpperCase() + obj.slice(1).toLowerCase();
        case 'title': need(0); return obj.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
        case 'isupper': need(0); return /\p{L}/u.test(obj) && obj === obj.toUpperCase();
        case 'islower': need(0); return /\p{L}/u.test(obj) && obj === obj.toLowerCase();
        case 'join': {
          need(1);
          const items = Array.from(seqOf(args[0], ctx));
          items.forEach(x => { if (typeof x !== 'string') throw fail(ctx, 'join() соединяет только строки, а в списке есть ' + typeName(x) + ' — используйте str()'); });
          return items.join(obj);
        }
        case 'isdigit': need(0); return obj.length > 0 && /^\d+$/.test(obj);
        case 'isalpha': need(0); return obj.length > 0 && /^\p{L}+$/u.test(obj);
        case 'replace': need(2); return obj.split(str(args[0])).join(str(args[1]));
        case 'count': need(1); return args[0] === '' ? obj.length + 1 : obj.split(str(args[0])).length - 1;
        case 'find': need(1); return obj.indexOf(str(args[0]));
        case 'startswith': need(1); return obj.startsWith(str(args[0]));
        case 'endswith': need(1); return obj.endsWith(str(args[0]));
        case 'split': {
          // split(разделитель, сколько_раз): "a b c".split(" ", 1) → ['a', 'b c']
          const max = args.length > 1 ? +args[1] : -1;
          if (!args.length || args[0] === null) {
            const parts = obj.trim().split(/\s+/).filter(Boolean);
            if (max < 0 || parts.length <= max + 1) return parts;
            const head = parts.slice(0, max), rest = obj.trim().replace(new RegExp('^(\\S+\\s+){' + max + '}'), '');
            return head.concat([rest]);
          }
          const sep = str(args[0]);
          if (sep === '') throw fail(ctx, 'split(""): разделитель не может быть пустым', 'ValueError');
          const parts = obj.split(sep);
          return max < 0 || parts.length <= max + 1 ? parts : parts.slice(0, max).concat([parts.slice(max).join(sep)]);
        }
      }
    }
    if (Array.isArray(obj)) {
      switch (name) {
        case 'append': need(1); obj.push(args[0]); return null;
        case 'copy': need(0); return obj.slice();
        case 'extend': need(1); obj.push(...Array.from(seqOf(args[0], ctx))); return null;
        case 'insert': {
          need(2);
          if (!isIntLike(args[0])) throw fail(ctx, 'первый аргумент insert() — номер позиции (целое число)');
          let i = +args[0];
          if (i < 0) i = Math.max(0, obj.length + i);
          obj.splice(Math.min(i, obj.length), 0, args[1]);
          return null;
        }
        case 'remove': {
          need(1);
          const i = obj.findIndex(v => pyEq(v, args[0]));
          if (i < 0) throw fail(ctx, 'remove(): элемента ' + repr(args[0]) + ' нет в списке');
          obj.splice(i, 1);
          return null;
        }
        case 'reverse': need(0); obj.reverse(); return null;
        case 'sort': need(0); sortList(obj, truthy(kw.reverse === undefined ? false : kw.reverse), ctx, kw.key); return null;
        case 'clear': need(0); obj.length = 0; return null;
        case 'pop':
          if (!obj.length) throw fail(ctx, 'нельзя взять элемент из пустого списка');
          return args.length ? obj.splice(toIndex(args[0], obj.length, ctx), 1)[0] : obj.pop();
        case 'count': need(1); return obj.filter(v => pyEq(v, args[0])).length;
        case 'index': {
          need(1);
          const i = obj.findIndex(v => pyEq(v, args[0]));
          if (i < 0) throw fail(ctx, repr(args[0]) + ' нет в списке', 'ValueError');
          return i;
        }
      }
    }
    if (obj instanceof PyTuple) {
      switch (name) {
        case 'count': need(1); return obj.items.filter(v => pyEq(v, args[0])).length;
        case 'index': { need(1); const i = obj.items.findIndex(v => pyEq(v, args[0])); if (i < 0) throw fail(ctx, repr(args[0]) + ' нет в кортеже', 'ValueError'); return i; }
      }
      if (['append', 'remove', 'insert', 'pop', 'sort', 'extend'].includes(name)) throw fail(ctx, 'у кортежа нет метода ' + name + '() — кортеж неизменяемый. Нужно менять — используйте список', 'AttributeError');
    }
    if (obj instanceof PyDict) {
      const entries = () => Array.from(obj.m.values());
      switch (name) {
        case 'keys': need(0); return entries().map(e => e[0]);
        case 'values': need(0); return entries().map(e => e[1]);
        case 'items': need(0); return entries().map(e => new PyTuple([e[0], e[1]]));
        case 'get': { range(1, 2); const e = obj.m.get(keyOf(args[0], ctx)); return e ? e[1] : args.length > 1 ? args[1] : null; }
        case 'pop': {
          range(1, 2);
          const k = keyOf(args[0], ctx), e = obj.m.get(k);
          if (!e) { if (args.length > 1) return args[1]; throw fail(ctx, 'в словаре нет ключа ' + repr(args[0]), 'KeyError'); }
          obj.m.delete(k);
          return e[1];
        }
        case 'setdefault': { range(1, 2); const k = keyOf(args[0], ctx); if (!obj.m.has(k)) obj.m.set(k, [args[0], args.length > 1 ? args[1] : null]); return obj.m.get(k)[1]; }
        case 'update': {
          need(1);
          if (args[0] instanceof PyDict) args[0].m.forEach((e, k) => obj.m.set(k, [e[0], e[1]]));
          else Array.from(seqOf(args[0], ctx)).forEach(p => { const it = Array.from(seqOf(p, ctx)); obj.m.set(keyOf(it[0], ctx), [it[0], it[1]]); });
          return null;
        }
        case 'clear': need(0); obj.m.clear(); return null;
        case 'copy': { need(0); const d = new PyDict(); obj.m.forEach((e, k) => d.m.set(k, [e[0], e[1]])); return d; }
      }
      if (name === 'append' || name === 'add') throw fail(ctx, 'у словаря нет метода ' + name + '() — новое значение добавляют так: d[ключ] = значение', 'AttributeError');
    }
    if (obj instanceof PySet) {
      const other = () => { need(1); const r = new PySet(); Array.from(seqOf(args[0], ctx)).forEach(x => r.m.set(keyOf(x, ctx), x)); return r; };
      switch (name) {
        case 'add': need(1); obj.m.set(keyOf(args[0], ctx), args[0]); return null;
        case 'remove': { need(1); const k = keyOf(args[0], ctx); if (!obj.m.has(k)) throw fail(ctx, 'элемента ' + repr(args[0]) + ' нет в множестве', 'KeyError'); obj.m.delete(k); return null; }
        case 'discard': need(1); obj.m.delete(keyOf(args[0], ctx)); return null;
        case 'pop': { need(0); if (!obj.m.size) throw fail(ctx, 'множество пустое', 'KeyError'); const [k, v] = obj.m.entries().next().value; obj.m.delete(k); return v; }
        case 'clear': need(0); obj.m.clear(); return null;
        case 'copy': { need(0); const r = new PySet(); obj.m.forEach((v, k) => r.m.set(k, v)); return r; }
        case 'union': return binop('|', obj, other(), ctx);
        case 'intersection': return binop('&', obj, other(), ctx);
        case 'difference': return binop('-', obj, other(), ctx);
        case 'symmetric_difference': return binop('^', obj, other(), ctx);
        case 'issubset': return compare('<=', obj, other(), ctx);
        case 'issuperset': return compare('>=', obj, other(), ctx);
        case 'update': { const o = other(); o.m.forEach((v, k) => obj.m.set(k, v)); return null; }
      }
      if (name === 'append') throw fail(ctx, 'у множества нет append() — элемент добавляют методом add()', 'AttributeError');
    }
    throw fail(ctx, 'у объекта типа ' + typeName(obj) + ' нет метода ' + name + '()', 'AttributeError');
  }

  // Генератор списка. Переменные цикла, как в Python 3, не «вытекают» наружу.
  // Каждый элемент — шаг программы, чтобы бесконечные и огромные списки останавливались лимитом шагов.
  function listComp(n, ctx) {
    const gens = n.gens || [{ names: n.names, iter: n.iter, cond: n.cond }];
    const scope = ctx.vars;
    const allNames = Array.from(new Set(gens.flatMap(g => g.names)));
    const saved = allNames.map(v => [v, Object.prototype.hasOwnProperty.call(scope, v), scope[v]]);
    const out = n.k === 'dictcomp' ? new PyDict() : n.k === 'setcomp' ? new PySet() : [];
    const emit = () => {
      if (n.k === 'dictcomp') { const k = evaluate(n.key, ctx); out.m.set(keyOf(k, ctx), [k, evaluate(n.elt, ctx)]); }
      else if (n.k === 'setcomp') { const x = evaluate(n.elt, ctx); out.m.set(keyOf(x, ctx), x); }
      else out.push(evaluate(n.elt, ctx));
    };
    const loop = gi => {
      if (gi === gens.length) return emit();
      const g = gens[gi];
      for (const v of Array.from(seqOf(evaluate(g.iter, ctx), ctx, true))) {
        if (++ctx.steps > ctx.maxSteps) step(ctx, n.line);
        if (g.names.length > 1) assign(forTuple(g.names), v, ctx); else scope[g.names[0]] = v;
        if (g.cond && !truthy(evaluate(g.cond, ctx))) continue;
        loop(gi + 1);
      }
    };
    try { loop(0); }
    finally {
      saved.forEach(([v, had, old]) => { if (had) scope[v] = old; else delete scope[v]; });
    }
    return out;
  }

  function evaluate(n, ctx) {
    switch (n.k) {
      case 'num': return n.f ? new PyFloat(n.v) : n.v;
      case 'str': return n.v;
      case 'const': return n.v;
      case 'name': return lookup(n.v, ctx, false);
      case 'tuple': return new PyTuple(n.items.map(x => evaluate(x, ctx)));
      case 'list': return n.items.map(x => evaluate(x, ctx));
      case 'listcomp':
      case 'dictcomp':
      case 'setcomp': return listComp(n, ctx);
      case 'dict': {
        const d = new PyDict();
        n.items.forEach(([kn, vn]) => { const k = evaluate(kn, ctx); d.m.set(keyOf(k, ctx), [k, evaluate(vn, ctx)]); });
        return d;
      }
      case 'set': {
        const st = new PySet();
        n.items.forEach(x => { const v = evaluate(x, ctx); st.m.set(keyOf(v, ctx), v); });
        return st;
      }
      case 'lambda': {
        const scope = ctx.vars;
        const f = new PyFunc('<lambda>', (args, kw, cx) => {
          if (args.length !== n.params.length) throw fail(cx, 'lambda ожидает ' + n.params.length + ' аргумент(а), а получила ' + args.length);
          const local = Object.create(scope);
          n.params.forEach((p, i) => { local[p] = args[i]; });
          const saved = cx.vars;
          cx.vars = local;
          try { return evaluate(n.body, cx); } finally { cx.vars = saved; }
        });
        return f;
      }
      case 'fstr': return n.parts.map(p => (typeof p === 'string' ? p : formatSpec(evaluate(p.e, ctx), p.spec, ctx))).join('');
      case 'or': { const a = evaluate(n.a, ctx); return truthy(a) ? a : evaluate(n.b, ctx); }
      case 'and': { const a = evaluate(n.a, ctx); return truthy(a) ? evaluate(n.b, ctx) : a; }
      case 'not': return !truthy(evaluate(n.e, ctx));
      case 'neg':
      case 'pos': {
        const v = evaluate(n.e, ctx);
        if (!isNum(v)) throw fail(ctx, 'унарный ' + (n.k === 'neg' ? 'минус' : 'плюс') + ' не работает для ' + typeName(v));
        return mkNum(n.k === 'neg' ? -numVal(v) : numVal(v), isFloat(v));
      }
      case 'bin': return binop(n.op, evaluate(n.a, ctx), evaluate(n.b, ctx), ctx);
      case 'cmp': {
        let left = evaluate(n.first, ctx);
        for (let i = 0; i < n.ops.length; i++) {
          const right = evaluate(n.rest[i], ctx);
          if (!compare(n.ops[i], left, right, ctx)) return false;
          left = right;
        }
        return true;
      }
      case 'ifexp': return truthy(evaluate(n.c, ctx)) ? evaluate(n.a, ctx) : evaluate(n.b, ctx);
      case 'index': return getIndex(evaluate(n.obj, ctx), n.idx, ctx);
      case 'attr': {
        const o = evaluate(n.obj, ctx);
        const v = getAttr(o, n.name, ctx);
        if (v === undefined && callMethodExists(o, n.name)) {
          const name = n.name;
          return B(name, (args, kw, cx) => callMethod(o, name, args, kw, cx));
        }
        if (v === undefined) throw fail(ctx, 'у ' + typeName(o) + ' нет атрибута ' + n.name + (callMethodExists(o, n.name) ? ' — это метод, нужны скобки: .' + n.name + '()' : ''), 'AttributeError');
        return v;
      }
      case 'call': {
        const c = prepCall(n, ctx);
        if (c.cls) return instantiate(c.cls, c.args, c.kw, ctx);
        return c.obj !== undefined ? callMethod(c.obj, n.fn.name, c.args, c.kw, ctx) : c.f.fn(c.args, c.kw, ctx);
      }
    }
    throw fail(ctx, 'неизвестное выражение');
  }

  // ---------------------------------------------------------------- атрибуты и объекты
  // self.__secret внутри класса Account хранится как _Account__secret — снаружи obj.__secret не найдётся (как в Python)
  function mangle(name, ctx) {
    if (!/^__/.test(name) || /__$/.test(name)) return name;
    const cls = ctx.frame && ctx.frame.cls;
    return '_' + (cls ? cls.name : '') + name;
  }
  function bind(f, self) {
    const b = new PyFunc(f.name, (args, kw, cx) => f.fn([self].concat(args), kw, cx), f.user);
    b.self = self; b.defaults = f.defaults; b.cls = f.cls;
    return b;
  }
  const METHODS = {
    str: 'upper lower strip lstrip rstrip capitalize title isupper islower join isdigit isalpha replace count find startswith endswith split format ljust rjust center zfill index rfind isspace isalnum swapcase splitlines',
    list: 'append copy extend insert remove reverse sort clear pop count index',
    dict: 'keys values items get pop setdefault update clear copy',
    set: 'add remove discard pop clear copy union intersection difference symmetric_difference issubset issuperset update',
    tuple: 'count index'
  };
  const callMethodExists = (o, name) => { const ms = METHODS[typeName(o)]; return !!ms && ms.split(' ').includes(name); };
  // значение атрибута или undefined
  function getAttr(o, name, ctx) {
    if (o instanceof PyModule) return moduleAttr(o, name, ctx);
    if (o instanceof PyObject) {
      const nm = mangle(name, ctx);
      if (nm in o.attrs) return o.attrs[nm];
      const v = classAttr(o.cls, nm);
      if (v !== undefined) return v instanceof PyFunc && v.user ? bind(v, o) : v;
      if (name === '__class__') return o.cls;
      if (name === 'args' && isExcClass(o.cls)) return new PyTuple([]);
      if (/^__\w*[^_]$/.test(name)) throw fail(ctx, 'атрибут ' + name + ' закрытый (начинается с __) — снаружи класса к нему обратиться нельзя. Добавьте метод, который его возвращает', 'AttributeError');
      throw fail(ctx, 'у объекта ' + o.cls.name + ' нет атрибута ' + name, 'AttributeError');
    }
    if (o instanceof PyClass) {
      if (name === '__name__') return o.name;
      const v = classAttr(o, mangle(name, ctx));
      if (v === undefined) throw fail(ctx, 'у класса ' + o.name + ' нет атрибута ' + name, 'AttributeError');
      return v;
    }
    if (o instanceof PySuper) {
      const v = classAttr(o.cls, name);
      if (v instanceof PyFunc && v.user) return bind(v, o.self);
      if (v !== undefined) return v;
      if (name === '__init__') return B('__init__', args => { if (isExcClass(o.self.cls)) o.self.attrs.args = new PyTuple(args); return null; });
      throw fail(ctx, 'у родительского класса нет ' + name, 'AttributeError');
    }
    if (o instanceof PyExc) { if (name === 'args') return new PyTuple(o.args); return undefined; }
    if (o instanceof PyFunc && o.attrs && name in o.attrs) return o.attrs[name];
    if (o && o.getattr) return o.getattr(name, ctx);
    return undefined;
  }
  function setAttr(o, name, v, ctx) {
    if (o instanceof PyObject) { o.attrs[mangle(name, ctx)] = v; return; }
    if (o instanceof PyClass) { o.attrs[name] = v; return; }
    throw fail(ctx, 'у ' + typeName(o) + ' нельзя менять атрибуты', 'AttributeError');
  }
  // Dog("Шарик") — создаём объект и вызываем __init__
  function* instantiateGen(cls, args, kw, ctx) {
    const obj = new PyObject(cls);
    const init = classAttr(cls, '__init__');
    if (init instanceof PyFunc) {
      const r = init.user ? yield* invoke(bind(init, obj), args, kw, ctx) : init.fn([obj].concat(args), kw, ctx);
      if (r !== null && r !== undefined) throw fail(ctx, '__init__ не должен возвращать значение (return без значения)');
    } else if (isExcClass(cls)) obj.attrs.args = new PyTuple(args);
    else if (args.length || Object.keys(kw).length) throw fail(ctx, 'у класса ' + cls.name + ' нет метода __init__, поэтому аргументы при создании не нужны');
    return obj;
  }
  function instantiate(cls, args, kw, ctx) {
    const g = instantiateGen(cls, args, kw, ctx);
    let r;
    while (!(r = g.next()).done);
    return r.value;
  }

  // Аргументы вызова; *список раскладывается на отдельные аргументы
  const evalArgs = (list, ctx) => list.flatMap(x => (x.k === 'star' ? Array.from(seqOf(evaluate(x.e, ctx), ctx)) : [evaluate(x, ctx)]));

  // Вычисляет вызываемое и аргументы: { f, args, kw } или { obj, args, kw } для метода
  function prepCall(n, ctx) {
    const kwOf = () => { const kw = {}; for (const [k, v] of n.kw) kw[k] = evaluate(v, ctx); return kw; };
    if (n.fn.k === 'attr') {
      const obj = evaluate(n.fn.obj, ctx);
      const special = obj instanceof PyModule || obj instanceof PyObject || obj instanceof PyClass || obj instanceof PySuper || obj instanceof PyExc ||
        (obj instanceof PyFunc && obj.attrs) || (obj && obj.getattr);
      if (special) {
        const f = getAttr(obj, n.fn.name, ctx);
        if (f instanceof PyClass) return { cls: f, args: evalArgs(n.args, ctx), kw: kwOf() };
        if (!(f instanceof PyFunc)) throw fail(ctx, typeName(obj) + '.' + n.fn.name + ' — это не функция, скобки () не нужны', 'TypeError');
        return { f, args: evalArgs(n.args, ctx), kw: kwOf() };
      }
      return { obj, args: evalArgs(n.args, ctx), kw: kwOf() };
    }
    const f = n.fn.k === 'name' ? lookup(n.fn.v, ctx, true) : evaluate(n.fn, ctx);
    if (f instanceof PyClass) return { cls: f, args: evalArgs(n.args, ctx), kw: kwOf() };
    if (!(f instanceof PyFunc)) {
      throw fail(ctx, (n.fn.k === 'name' ? n.fn.v + ' — это ' : '') + typeName(f) + ', а не функция, его нельзя вызвать со скобками ()');
    }
    return { f, args: evalArgs(n.args, ctx), kw: kwOf() };
  }

  // Выражение на верхнем уровне строки: вызов своей функции выполняется пошагово (yield*),
  // чтобы трассировка и игры видели строки внутри неё. Вложенные вызовы выполняются целиком.
  function* evalTop(e, ctx) {
    if (e.k === 'call') {
      const c = prepCall(e, ctx);
      if (c.cls) return yield* instantiateGen(c.cls, c.args, c.kw, ctx);
      if (c.obj !== undefined) return callMethod(c.obj, e.fn.name, c.args, c.kw, ctx);
      if (c.f.user) return yield* invoke(c.f, c.args, c.kw, ctx);
      return c.f.fn(c.args, c.kw, ctx);
    }
    return evaluate(e, ctx);
  }

  const MAX_DEPTH = 200;

  function makeFunc(d, ctx) {
    const f = new PyFunc(d.name, (args, kw, cx) => {
      const g = invoke(f, args, kw, cx);
      let r;
      while (!(r = g.next()).done);
      return r.value;
    }, d);
    // значения по умолчанию вычисляются один раз — при def, как в Python
    f.defaults = d.params.map(p => (p.def ? evaluate(p.def, ctx) : undefined));
    return f;
  }

  function* invoke(f, args, kw, ctx) {
    const d = f.user, name = d.name, ps = d.params;
    if (f.self !== undefined) args = [f.self].concat(args);
    if (args.length > ps.length) {
      throw fail(ctx, 'функция ' + name + '() принимает ' + ps.length + ' аргумент(а), а передано ' + args.length);
    }
    const local = Object.create(null);
    ps.forEach((p, i) => { if (i < args.length) local[p.name] = args[i]; });
    for (const k of Object.keys(kw)) {
      if (!ps.some(p => p.name === k)) throw fail(ctx, 'у функции ' + name + '() нет параметра ' + k);
      if (k in local) throw fail(ctx, 'параметр ' + k + ' функции ' + name + '() получил значение дважды');
      local[k] = kw[k];
    }
    ps.forEach((p, i) => {
      if (p.name in local) return;
      if (f.defaults[i] === undefined) throw fail(ctx, 'при вызове ' + name + '() не передан аргумент ' + p.name);
      local[p.name] = f.defaults[i];
    });
    if (ctx.depth >= MAX_DEPTH) {
      const e = fail(ctx, 'слишком глубокая рекурсия (больше ' + MAX_DEPTH + ' вложенных вызовов) — проверьте, есть ли у функции ' + name + '() условие остановки', 'RecursionError');
      e.fatal = true;
      throw e;
    }
    const saved = { vars: ctx.vars, frame: ctx.frame, line: ctx.line };
    ctx.vars = local;
    ctx.frame = { def: d, cls: f.cls || null };
    ctx.depth++;
    let r;
    try {
      r = yield* execBlock(d.body, ctx);
    } finally {
      ctx.vars = saved.vars;
      ctx.frame = saved.frame;
      ctx.line = saved.line;
      ctx.depth--;
    }
    return r instanceof Ret ? r.v : null;
  }

  // ---------------------------------------------------------------- исключения
  // цепочка типов ошибки: ['ZeroDivisionError', 'ArithmeticError', 'Exception']
  function excChain(e) {
    const out = [];
    if (e.exc instanceof PyObject) for (let c = e.exc.cls; c instanceof PyClass; c = c.base) out.push(c.name);
    for (let t = e.exc instanceof PyObject ? excBase(e.exc.cls) : e.type; t; t = EXC_PARENT[t]) out.push(t);
    if (!out.includes('Exception')) out.push('Exception');
    return out;
  }
  function excMatches(v, e, ctx) {
    const list = v instanceof PyTuple ? v.items : [v];
    const chain = excChain(e);
    return list.some(x => {
      if (x instanceof PyFunc && x.isExc) return chain.includes(x.name);
      if (x instanceof PyClass) return chain.includes(x.name);
      throw fail(ctx, 'после except пишут тип ошибки, например: except ValueError:', 'TypeError');
    });
  }
  // значение для «except … as e»
  function excValue(e) { return e.exc || new PyExc(e.type, e.msg, [e.msg]); }
  function makeRaise(v, ctx) {
    if (v instanceof PyFunc && v.isExc) v = new PyExc(v.name, '', []);
    else if (v instanceof PyClass && isExcClass(v)) v = instantiate(v, [], {}, ctx);
    let type, msg;
    if (v instanceof PyExc) { type = v.type; msg = v.msg; }
    else if (v instanceof PyObject && isExcClass(v.cls)) { type = v.cls.name; msg = str(v, ctx); }
    else throw fail(ctx, 'raise можно только исключение, например: raise ValueError("текст")', 'TypeError');
    const err = new PyError(type + (msg ? ': ' + msg : ''), ctx.line, type);
    err.exc = v;
    err.msg = msg;
    return err;
  }

  function* execBlock(body, ctx) {
    for (const s of body) {
      const r = yield* execStmt(s, ctx);
      if (r) return r;
    }
  }

  function* execStmt(s, ctx) {
    ctx.line = s.line;
    switch (s.k) {
      case 'expr':
        yield* evalTop(s.e, ctx);
        yield step(ctx, s.line);
        return;
      case 'assign': {
        const v = yield* evalTop(s.value, ctx);
        for (const t of s.targets) assign(t, v, ctx);
        yield step(ctx, s.line);
        return;
      }
      case 'aug': {
        const cur = s.target.k === 'name' ? lookup(s.target.v, ctx, false) : evaluate(s.target, ctx);
        assign(s.target, binop(s.op, cur, evaluate(s.value, ctx), ctx), ctx);
        yield step(ctx, s.line);
        return;
      }
      case 'pass':
      case 'global':
        yield step(ctx, s.line);
        return;
      case 'import':
        ctx.line = s.line;
        s.mods.forEach(([m, a]) => setVar(a || m, getModule(m, ctx), ctx));
        yield step(ctx, s.line);
        return;
      case 'from': {
        ctx.line = s.line;
        const mod = getModule(s.mod, ctx);
        const names = s.names === '*' ? Object.keys(mod.attrs).map(n => [n, null]) : s.names;
        names.forEach(([n, a]) => {
          if (!(n in mod.attrs)) throw fail(ctx, 'в модуле ' + s.mod + ' нет ' + n);
          setVar(a || n, mod.attrs[n], ctx);
        });
        yield step(ctx, s.line);
        return;
      }
      case 'def': {
        let f = makeFunc(s, ctx);
        // декораторы применяются снизу вверх: @app.route("/") регистрирует функцию как страницу сайта
        for (const dn of (s.decorators || []).slice().reverse()) {
          const dec = evaluate(dn, ctx);
          if (!(dec instanceof PyFunc)) throw fail(ctx, 'декоратор должен быть функцией', 'TypeError');
          f = dec.fn([f], {}, ctx);
        }
        setVar(s.name, f, ctx);
        yield step(ctx, s.line);
        return;
      }
      case 'class': {
        let base = null;
        if (s.base) {
          base = evaluate(s.base, ctx);
          if (!(base instanceof PyClass) && !(base instanceof PyFunc && base.isExc)) throw fail(ctx, 'наследовать можно только от класса, а ' + typeName(base) + ' — не класс');
        }
        const ns = Object.create(null);
        const saved = { vars: ctx.vars, frame: ctx.frame };
        ctx.vars = ns;
        ctx.frame = { def: { name: s.name, locals: new Set(), globals: new Set() }, cls: null };
        try { yield* execBlock(s.body, ctx); } finally { ctx.vars = saved.vars; ctx.frame = saved.frame; }
        const cls = new PyClass(s.name, base, ns);
        for (const k of Object.keys(ns)) if (ns[k] instanceof PyFunc && ns[k].user) ns[k].cls = cls;
        ctx.line = s.line;
        setVar(s.name, cls, ctx);
        yield step(ctx, s.line);
        return;
      }
      case 'try': {
        let r;
        try {
          try {
            r = yield* execBlock(s.body, ctx);
          } catch (e) {
            if (!(e instanceof PyError) || e.fatal) throw e;
            const hd = s.handlers.find(x => !x.types || excMatches(evaluate(x.types, ctx), e, ctx));
            if (!hd) throw e;
            ctx.line = hd.line;
            if (hd.as) setVar(hd.as, excValue(e), ctx);
            yield step(ctx, hd.line);
            const savedExc = ctx.curExc;
            ctx.curExc = e;
            try { return yield* execBlock(hd.body, ctx); } finally { ctx.curExc = savedExc; }
          }
          if (s.orelse && !r) r = yield* execBlock(s.orelse, ctx);
          return r;
        } finally {
          if (s.fin) {
            const fr = yield* execBlock(s.fin, ctx);
            if (fr) return fr;   // eslint-disable-line no-unsafe-finally
          }
        }
      }
      case 'raise': {
        yield step(ctx, s.line);
        if (!s.e) {
          if (!ctx.curExc) throw fail(ctx, 'raise без исключения можно писать только внутри except', 'RuntimeError');
          throw ctx.curExc;
        }
        throw makeRaise(evaluate(s.e, ctx), ctx);
      }
      case 'assert': {
        const ok = truthy(evaluate(s.cond, ctx));
        yield step(ctx, s.line);
        if (!ok) {
          const msg = s.msg ? str(evaluate(s.msg, ctx), ctx) : '';
          throw makeRaise(new PyExc('AssertionError', msg, s.msg ? [msg] : []), ctx);
        }
        return;
      }
      case 'del':
        for (const t of s.targets) {
          if (t.k === 'name') {
            if (!(t.v in ctx.vars)) throw fail(ctx, 'переменная ' + t.v + ' не определена', 'NameError');
            delete ctx.vars[t.v];
          } else if (t.k === 'attr') {
            const o = evaluate(t.obj, ctx);
            if (!(o instanceof PyObject) || !(mangle(t.name, ctx) in o.attrs)) throw fail(ctx, 'у объекта нет атрибута ' + t.name, 'AttributeError');
            delete o.attrs[mangle(t.name, ctx)];
          } else {
            const o = evaluate(t.obj, ctx);
            if (t.idx.k === 'slice') {
              if (!Array.isArray(o)) throw fail(ctx, 'удалять срез можно только из списка');
              const ev = x => (x ? +evaluate(x, ctx) : null);
              const idx = sliceIdx(o.length, ev(t.idx.a), ev(t.idx.b), ev(t.idx.c), ctx).sort((a, b) => b - a);
              idx.forEach(i => o.splice(i, 1));
            } else if (Array.isArray(o)) o.splice(toIndex(evaluate(t.idx, ctx), o.length, ctx), 1);
            else if (o instanceof PyDict) {
              const k = evaluate(t.idx, ctx), kk = keyOf(k, ctx);
              if (!o.m.has(kk)) throw fail(ctx, 'в словаре нет ключа ' + repr(k), 'KeyError');
              o.m.delete(kk);
            } else throw fail(ctx, 'del работает со списком и словарём, а не с ' + typeName(o));
          }
        }
        yield step(ctx, s.line);
        return;
      case 'with': {
        const v = evaluate(s.e, ctx);
        if (s.as) setVar(s.as, v, ctx);
        yield step(ctx, s.line);
        try { return yield* execBlock(s.body, ctx); }
        finally { if (v && v.close) v.close(); }
      }
      case 'return': {
        const v = s.value ? yield* evalTop(s.value, ctx) : null;
        yield step(ctx, s.line);
        return new Ret(v);
      }
      case 'break':
      case 'continue':
        yield step(ctx, s.line);
        return s.k;
      case 'if':
        for (const b of s.branches) {
          ctx.line = b.line;
          const c = truthy(evaluate(b.cond, ctx));
          yield step(ctx, b.line);
          if (c) return yield* execBlock(b.body, ctx);
        }
        if (s.orelse) return yield* execBlock(s.orelse, ctx);
        return;
      case 'while':
        for (;;) {
          ctx.line = s.line;
          const c = truthy(evaluate(s.cond, ctx));
          yield step(ctx, s.line);
          if (!c) return s.orelse ? yield* execBlock(s.orelse, ctx) : undefined;
          const r = yield* execBlock(s.body, ctx);
          if (r === 'break') return;
          if (r instanceof Ret) return r;
        }
      case 'for': {
        const seq = seqOf(evaluate(s.iter, ctx), ctx, true);
        if (Array.isArray(seq)) {
          // список проходим «вживую», как в Python
          for (let i = 0; i < seq.length; i++) {
            setFor(s, seq[i], ctx);
            ctx.line = s.line;
            yield step(ctx, s.line);
            const r = yield* execBlock(s.body, ctx);
            if (r === 'break') return;
            if (r instanceof Ret) return r;
          }
        } else {
          for (const v of seq) {
            setFor(s, v, ctx);
            ctx.line = s.line;
            yield step(ctx, s.line);
            const r = yield* execBlock(s.body, ctx);
            if (r === 'break') return;
            if (r instanceof Ret) return r;
          }
        }
        if (s.orelse) return yield* execBlock(s.orelse, ctx);
        return;
      }
    }
  }

  // ---------------------------------------------------------------- встроенные функции
  function noKw(name, kw, ctx) {
    const k = Object.keys(kw);
    if (k.length) throw fail(ctx, 'функция ' + name + '() не знает параметра ' + k[0]);
  }

  function argCount(name, args, min, max, ctx) {
    if (args.length < min || args.length > max) {
      const what = min === max ? String(min) : 'от ' + min + ' до ' + max;
      throw fail(ctx, 'функция ' + name + '() ожидает ' + what + ' аргумент(а), а получила ' + args.length);
    }
  }

  function minmax(name, args, ctx, sign, kw) {
    for (const k of Object.keys(kw || {})) if (k !== 'key' && k !== 'default') throw fail(ctx, 'функция ' + name + '() не знает параметра ' + k);
    const key = kw && kw.key;
    if (key !== undefined && key !== null && !(key instanceof PyFunc)) throw fail(ctx, 'key= — это функция, например key=len');
    let items = args;
    if (args.length === 1) items = Array.from(seqOf(args[0], ctx));
    if (!items.length) {
      if (kw && kw.default !== undefined) return kw.default;
      throw fail(ctx, name + '() от пустой последовательности', 'ValueError');
    }
    const k = v => (key ? key.fn([v], {}, ctx) : v);
    let best = items[0], bk = k(best);
    for (const v of items.slice(1)) { const vk = k(v); if (compare(sign, vk, bk, ctx)) { best = v; bk = vk; } }
    return best;
  }

  function bankers(x) {
    const f = Math.floor(x), d = x - f;
    if (d > 0.5) return f + 1;
    if (d < 0.5) return f;
    return f % 2 === 0 ? f : f + 1;
  }

  const B = (name, fn) => new PyFunc(name, fn);
  const BUILTINS = {
    print: B('print', (args, kw, ctx) => {
      for (const k of Object.keys(kw)) if (k !== 'sep' && k !== 'end') throw fail(ctx, 'функция print() не знает параметра ' + k);
      const sep = kw.sep === undefined || kw.sep === null ? ' ' : kw.sep;
      const end = kw.end === undefined || kw.end === null ? '\n' : kw.end;
      if (typeof sep !== 'string' || typeof end !== 'string') throw fail(ctx, 'sep и end у print() должны быть строками');
      ctx.out.push(args.map(a => str(a, ctx)).join(sep) + end);
      return null;
    }),
    input: B('input', (args, kw, ctx) => {
      noKw('input', kw, ctx);
      argCount('input', args, 0, 1, ctx);
      if (ctx.inputIdx >= ctx.inputs.length) throw fail(ctx, 'программе не хватило входных данных — input() вызван больше раз, чем дано значений');
      return ctx.inputs[ctx.inputIdx++];
    }),
    int: B('int', (args, kw, ctx) => {
      noKw('int', kw, ctx);
      argCount('int', args, 0, 2, ctx);
      if (!args.length) return 0;
      const v = args[0];
      if (args.length === 2) {
        // int("1011", 2) — из другой системы счисления
        const base = +args[1], s = typeof v === 'string' ? v.trim().toLowerCase().replace(/^0[bxo]/, '') : '';
        const digits = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, base);
        if (typeof v !== 'string' || base < 2 || base > 36 || !s || ![...s].every(c => digits.includes(c))) throw fail(ctx, 'int() не может превратить ' + repr(v) + ' в число по основанию ' + args[1], 'ValueError');
        return parseInt(s, base);
      }
      if (typeof v === 'string') {
        const s = v.trim();
        if (!/^[+-]?\d+$/.test(s)) throw fail(ctx, 'int() не может превратить ' + reprStr(v) + ' в целое число', 'ValueError');
        return parseInt(s, 10);
      }
      if (isNum(v)) return Math.trunc(numVal(v));
      throw fail(ctx, 'int() не может превратить ' + typeName(v) + ' в число');
    }),
    float: B('float', (args, kw, ctx) => {
      noKw('float', kw, ctx);
      argCount('float', args, 0, 1, ctx);
      if (!args.length) return new PyFloat(0);
      const v = args[0];
      if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) return new PyFloat(parseFloat(s));
        if (/^[+-]?inf(inity)?$/.test(s)) return new PyFloat(s[0] === '-' ? -Infinity : Infinity);
        throw fail(ctx, 'float() не может превратить ' + reprStr(v) + ' в число', 'ValueError');
      }
      if (isNum(v)) return new PyFloat(numVal(v));
      throw fail(ctx, 'float() не может превратить ' + typeName(v) + ' в число');
    }),
    str: B('str', (args, kw, ctx) => { noKw('str', kw, ctx); argCount('str', args, 0, 1, ctx); return args.length ? str(args[0], ctx) : ''; }),
    bool: B('bool', (args, kw, ctx) => { noKw('bool', kw, ctx); argCount('bool', args, 0, 1, ctx); return args.length ? truthy(args[0]) : false; }),
    len: B('len', (args, kw, ctx) => {
      noKw('len', kw, ctx);
      argCount('len', args, 1, 1, ctx);
      const v = args[0];
      if (typeof v === 'string') return Array.from(v).length;
      if (Array.isArray(v)) return v.length;
      if (v instanceof PyTuple) return v.items.length;
      if (v instanceof PyRange) return v.length;
      if (v instanceof PyDict || v instanceof PySet) return v.m.size;
      if (v instanceof PyObject) { const f = classAttr(v.cls, '__len__'); if (f instanceof PyFunc) return f.fn([v], {}, ctx); }
      throw fail(ctx, 'у объекта типа ' + typeName(v) + ' нет длины');
    }),
    abs: B('abs', (args, kw, ctx) => {
      noKw('abs', kw, ctx);
      argCount('abs', args, 1, 1, ctx);
      if (!isNum(args[0])) throw fail(ctx, 'abs() работает только с числами');
      return mkNum(Math.abs(numVal(args[0])), isFloat(args[0]));
    }),
    min: B('min', (args, kw, ctx) => minmax('min', args, ctx, '<', kw)),
    max: B('max', (args, kw, ctx) => minmax('max', args, ctx, '>', kw)),
    sum: B('sum', (args, kw, ctx) => {
      noKw('sum', kw, ctx);
      argCount('sum', args, 1, 2, ctx);
      let s = args.length > 1 ? args[1] : 0;
      for (const v of seqOf(args[0], ctx)) s = binop('+', s, v, ctx);
      return s;
    }),
    round: B('round', (args, kw, ctx) => {
      noKw('round', kw, ctx);
      argCount('round', args, 1, 2, ctx);
      const v = args[0];
      if (!isNum(v)) throw fail(ctx, 'round() работает только с числами');
      if (args.length === 1 || args[1] === null) return isFloat(v) ? bankers(v.v) : +v;
      if (!isFloat(v)) return +v;
      return new PyFloat(Number(v.v.toFixed(Math.max(0, +args[1]))));
    }),
    range: B('range', (args, kw, ctx) => {
      noKw('range', kw, ctx);
      argCount('range', args, 1, 3, ctx);
      for (const a of args) if (!isIntLike(a)) throw fail(ctx, 'range() принимает только целые числа, а получила ' + typeName(a));
      const n = args.map(Number);
      const [start, stop, st] = n.length === 1 ? [0, n[0], 1] : n.length === 2 ? [n[0], n[1], 1] : n;
      if (st === 0) throw fail(ctx, 'шаг range() не может быть равен 0');
      return new PyRange(start, stop, st);
    }),
    list: B('list', (args, kw, ctx) => {
      noKw('list', kw, ctx);
      argCount('list', args, 0, 1, ctx);
      return args.length ? Array.from(seqOf(args[0], ctx)) : [];
    }),
    sorted: B('sorted', (args, kw, ctx) => {
      for (const k of Object.keys(kw)) if (k !== 'reverse' && k !== 'key') throw fail(ctx, 'функция sorted() не знает параметра ' + k);
      argCount('sorted', args, 1, 1, ctx);
      return sortList(Array.from(seqOf(args[0], ctx)).slice(), truthy(kw.reverse === undefined ? false : kw.reverse), ctx, kw.key);
    }),
    reversed: B('reversed', (args, kw, ctx) => {
      noKw('reversed', kw, ctx);
      argCount('reversed', args, 1, 1, ctx);
      return Array.from(seqOf(args[0], ctx)).reverse();
    }),
    ord: B('ord', (args, kw, ctx) => {
      noKw('ord', kw, ctx);
      argCount('ord', args, 1, 1, ctx);
      if (typeof args[0] !== 'string' || Array.from(args[0]).length !== 1) throw fail(ctx, 'ord() ожидает строку из одного символа');
      return args[0].codePointAt(0);
    }),
    chr: B('chr', (args, kw, ctx) => {
      noKw('chr', kw, ctx);
      argCount('chr', args, 1, 1, ctx);
      if (!isIntLike(args[0]) || args[0] < 0 || args[0] > 0x10ffff) throw fail(ctx, 'chr() ожидает целое число — код символа');
      return String.fromCodePoint(+args[0]);
    }),
    type: B('type', (args, kw, ctx) => {
      noKw('type', kw, ctx);
      argCount('type', args, 1, 1, ctx);
      if (args[0] instanceof PyObject) return args[0].cls;
      const tn = typeName(args[0]);
      // type(5) == int — сравнение с самим типом, как в Python
      return BUILTINS[tn] && (BUILTINS[tn].isType || BUILTINS[tn].isExc) ? BUILTINS[tn] : "<class '" + tn + "'>";
    }),
    isinstance: B('isinstance', (args, kw, ctx) => {
      noKw('isinstance', kw, ctx);
      argCount('isinstance', args, 2, 2, ctx);
      const types = args[1] instanceof PyTuple ? args[1].items : [args[1]];
      if (!types.every(x => (x instanceof PyFunc && (x.isType || x.isExc)) || x instanceof PyClass)) throw fail(ctx, 'isinstance(x, тип): второй аргумент — тип или класс, например int');
      const o = args[0], tn = typeName(o);
      return types.some(x => {
        if (x instanceof PyClass) { for (let c = o instanceof PyObject ? o.cls : null; c instanceof PyClass; c = c.base) if (c === x) return true; return false; }
        if (x.isExc) return o instanceof PyExc ? excChain({ type: o.type }).includes(x.name) : o instanceof PyObject && excChain({ exc: o }).includes(x.name);
        return x.name === tn || (x.name === 'int' && tn === 'bool');
      });
    }),
    map: B('map', (args, kw, ctx) => {
      noKw('map', kw, ctx);
      if (args.length < 2 || !(args[0] instanceof PyFunc)) throw fail(ctx, 'map(функция, последовательность), например map(int, input().split())');
      const seqs = args.slice(1).map(a => Array.from(seqOf(a, ctx)));
      const n = Math.min(...seqs.map(x => x.length));
      return Array.from({ length: n }, (_, i) => args[0].fn(seqs.map(x => x[i]), {}, ctx));
    }),
    enumerate: B('enumerate', (args, kw, ctx) => {
      argCount('enumerate', args, 1, 2, ctx);
      const start = args.length > 1 ? args[1] : kw.start !== undefined ? kw.start : 0;
      if (!isIntLike(start)) throw fail(ctx, 'start у enumerate() — целое число');
      return Array.from(seqOf(args[0], ctx)).map((v, i) => new PyTuple([i + +start, v]));
    }),
    zip: B('zip', (args, kw, ctx) => {
      noKw('zip', kw, ctx);
      const seqs = args.map(a => Array.from(seqOf(a, ctx)));
      const n = seqs.length ? Math.min(...seqs.map(x => x.length)) : 0;
      return Array.from({ length: n }, (_, i) => new PyTuple(seqs.map(x => x[i])));
    }),
    divmod: B('divmod', (args, kw, ctx) => {
      noKw('divmod', kw, ctx);
      argCount('divmod', args, 2, 2, ctx);
      return new PyTuple([binop('//', args[0], args[1], ctx), binop('%', args[0], args[1], ctx)]);
    }),
    repr: B('repr', (args, kw, ctx) => { noKw('repr', kw, ctx); argCount('repr', args, 1, 1, ctx); return repr(args[0], ctx); }),
    format: B('format', (args, kw, ctx) => { noKw('format', kw, ctx); argCount('format', args, 1, 2, ctx); return formatSpec(args[0], args.length > 1 ? str(args[1]) : '', ctx); }),
    tuple: B('tuple', (args, kw, ctx) => { noKw('tuple', kw, ctx); argCount('tuple', args, 0, 1, ctx); return new PyTuple(args.length ? Array.from(seqOf(args[0], ctx)) : []); }),
    dict: B('dict', (args, kw, ctx) => {
      argCount('dict', args, 0, 1, ctx);
      const d = new PyDict();
      if (args.length) {
        if (args[0] instanceof PyDict) args[0].m.forEach((e, k) => d.m.set(k, [e[0], e[1]]));
        else Array.from(seqOf(args[0], ctx)).forEach(p => {
          const it = Array.from(seqOf(p, ctx));
          if (it.length !== 2) throw fail(ctx, 'dict() ожидает пары (ключ, значение)', 'ValueError');
          d.m.set(keyOf(it[0], ctx), [it[0], it[1]]);
        });
      }
      for (const k of Object.keys(kw)) d.m.set(keyOf(k, ctx), [k, kw[k]]);
      return d;
    }),
    set: B('set', (args, kw, ctx) => {
      noKw('set', kw, ctx);
      argCount('set', args, 0, 1, ctx);
      const r = new PySet();
      if (args.length) Array.from(seqOf(args[0], ctx)).forEach(x => r.m.set(keyOf(x, ctx), x));
      return r;
    }),
    any: B('any', (args, kw, ctx) => { noKw('any', kw, ctx); argCount('any', args, 1, 1, ctx); return Array.from(seqOf(args[0], ctx)).some(truthy); }),
    all: B('all', (args, kw, ctx) => { noKw('all', kw, ctx); argCount('all', args, 1, 1, ctx); return Array.from(seqOf(args[0], ctx)).every(truthy); }),
    filter: B('filter', (args, kw, ctx) => {
      noKw('filter', kw, ctx);
      argCount('filter', args, 2, 2, ctx);
      const f = args[0];
      if (f !== null && !(f instanceof PyFunc)) throw fail(ctx, 'filter(функция, последовательность)');
      return Array.from(seqOf(args[1], ctx)).filter(x => truthy(f ? f.fn([x], {}, ctx) : x));
    }),
    pow: B('pow', (args, kw, ctx) => { noKw('pow', kw, ctx); argCount('pow', args, 2, 2, ctx); return binop('**', args[0], args[1], ctx); }),
    bin: B('bin', (args, kw, ctx) => { argCount('bin', args, 1, 1, ctx); if (!isIntLike(args[0])) throw fail(ctx, 'bin() — только для целых чисел'); const n = +args[0]; return (n < 0 ? '-0b' : '0b') + Math.abs(n).toString(2); }),
    hex: B('hex', (args, kw, ctx) => { argCount('hex', args, 1, 1, ctx); if (!isIntLike(args[0])) throw fail(ctx, 'hex() — только для целых чисел'); const n = +args[0]; return (n < 0 ? '-0x' : '0x') + Math.abs(n).toString(16); }),
    oct: B('oct', (args, kw, ctx) => { argCount('oct', args, 1, 1, ctx); if (!isIntLike(args[0])) throw fail(ctx, 'oct() — только для целых чисел'); const n = +args[0]; return (n < 0 ? '-0o' : '0o') + Math.abs(n).toString(8); }),
    hasattr: B('hasattr', (args, kw, ctx) => {
      argCount('hasattr', args, 2, 2, ctx);
      try { return getAttr(args[0], str(args[1]), ctx) !== undefined; } catch (e) { if (e instanceof PyError && !e.fatal) return false; throw e; }
    }),
    super: B('super', (args, kw, ctx) => {
      const fr = ctx.frame;
      if (!fr || !fr.cls || !fr.def.params || !fr.def.params.length) throw fail(ctx, 'super() пишут внутри метода класса, например: super().__init__(name)');
      return new PySuper(fr.cls.base, ctx.vars[fr.def.params[0].name]);
    }),
    open: B('open', (args, kw, ctx) => {
      argCount('open', args, 1, 2, ctx);
      for (const k of Object.keys(kw)) if (k !== 'encoding' && k !== 'mode') throw fail(ctx, 'функция open() не знает параметра ' + k);
      const name = str(args[0]), mode = args.length > 1 ? str(args[1]) : kw.mode !== undefined ? str(kw.mode) : 'r';
      return new PyFile(name, mode, ctx);
    })
  };
  ['int', 'float', 'str', 'bool', 'list', 'tuple', 'range', 'dict', 'set'].forEach(n => { if (BUILTINS[n]) BUILTINS[n].isType = true; });
  // встроенные исключения: raise ValueError("текст"), except ZeroDivisionError:
  Object.keys(EXC_PARENT).forEach(name => {
    const f = B(name, (args, kw, ctx) => { noKw(name, kw, ctx); return new PyExc(name, args.length ? str(args[0], ctx) : '', args); });
    f.isExc = true;
    BUILTINS[name] = f;
  });

  // ---------------------------------------------------------------- файлы: open() работает с «диском» ctx.files
  class PyFile {
    constructor(name, mode, ctx) {
      if (!/^[rwa]b?$|^[rwa]\+?$/.test(mode)) throw fail(ctx, 'режим открытия файла: "r" — чтение, "w" — запись, "a" — дописать', 'ValueError');
      this.pyType = 'file';
      this.name = name; this.mode = mode[0]; this.ctx = ctx; this.closed = false; this.pos = 0;
      if (this.mode === 'r' && !(name in ctx.files)) throw fail(ctx, 'нет файла ' + reprStr(name) + ' — проверьте имя файла', 'FileNotFoundError');
      if (this.mode === 'w') ctx.files[name] = '';
      if (this.mode === 'a' && !(name in ctx.files)) ctx.files[name] = '';
    }
    check(write) {
      if (this.closed) throw fail(this.ctx, 'файл уже закрыт', 'ValueError');
      if (write && this.mode === 'r') throw fail(this.ctx, 'файл открыт для чтения ("r") — в него нельзя писать. Откройте с режимом "w" или "a"', 'OSError');
      if (!write && this.mode !== 'r') throw fail(this.ctx, 'файл открыт для записи — читать из него нельзя. Откройте с режимом "r"', 'OSError');
    }
    text() { return this.ctx.files[this.name]; }
    close() { this.closed = true; }
    pyRepr() { return "<файл '" + this.name + "'>"; }
    pyIter() { this.check(false); const rest = this.text().slice(this.pos); this.pos = this.text().length; return rest.match(/[^\n]*\n|[^\n]+$/g) || []; }
    getattr(name, ctx) {
      const self = this;
      const m = (fn) => B(name, (args, kw, cx) => fn(args, cx));
      switch (name) {
        case 'name': return this.name;
        case 'closed': return this.closed;
        case 'read': return m(() => { self.check(false); const r = self.text().slice(self.pos); self.pos = self.text().length; return r; });
        case 'readline': return m(() => { self.check(false); const t = self.text(); let j = t.indexOf('\n', self.pos); j = j < 0 ? t.length : j + 1; const r = t.slice(self.pos, j); self.pos = j; return r; });
        case 'readlines': return m(() => self.pyIter());
        case 'write': return m((args, cx) => {
          self.check(true);
          if (args.length !== 1 || typeof args[0] !== 'string') throw fail(cx, 'write() записывает только строку — числа переведите через str()', 'TypeError');
          cx.files[self.name] += args[0];
          return args[0].length;
        });
        case 'writelines': return m((args, cx) => { self.check(true); Array.from(seqOf(args[0], cx)).forEach(x => { cx.files[self.name] += str(x); }); return null; });
        case 'close': return m(() => { self.close(); return null; });
      }
      return undefined;
    }
  }

  // ---------------------------------------------------------------- модули math и random
  const num = (name, v, ctx) => {
    if (!isNum(v)) throw fail(ctx, name + '() работает только с числами, а получено ' + typeName(v));
    return numVal(v);
  };
  const F = (name, fn) => B(name, (args, kw, ctx) => { noKw(name, kw, ctx); return fn(args, ctx); });
  const f1 = (name, op, int) => F(name, (args, ctx) => {
    argCount(name, args, 1, 1, ctx);
    const r = op(num(name, args[0], ctx), ctx);
    return int ? r : mkNum(r, true);
  });
  const MATH = {
    pi: new PyFloat(Math.PI), e: new PyFloat(Math.E), inf: new PyFloat(Infinity), tau: new PyFloat(2 * Math.PI),
    sqrt: f1('sqrt', (x, ctx) => { if (x < 0) throw fail(ctx, 'math.sqrt: корень из отрицательного числа не извлекается'); return Math.sqrt(x); }),
    ceil: f1('ceil', x => Math.ceil(x), true),
    floor: f1('floor', x => Math.floor(x), true),
    trunc: f1('trunc', x => Math.trunc(x), true),
    fabs: f1('fabs', x => Math.abs(x)),
    sin: f1('sin', Math.sin), cos: f1('cos', Math.cos), tan: f1('tan', Math.tan),
    asin: f1('asin', Math.asin), acos: f1('acos', Math.acos), atan: f1('atan', Math.atan),
    radians: f1('radians', x => x * Math.PI / 180), degrees: f1('degrees', x => x * 180 / Math.PI),
    exp: f1('exp', Math.exp),
    log10: f1('log10', (x, ctx) => { if (x <= 0) throw fail(ctx, 'math.log10: число должно быть больше 0'); return Math.log10(x); }),
    log2: f1('log2', (x, ctx) => { if (x <= 0) throw fail(ctx, 'math.log2: число должно быть больше 0'); return Math.log2(x); }),
    log: F('log', (args, ctx) => {
      argCount('log', args, 1, 2, ctx);
      const x = num('log', args[0], ctx);
      if (x <= 0) throw fail(ctx, 'math.log: число должно быть больше 0');
      return mkNum(args.length > 1 ? Math.log(x) / Math.log(num('log', args[1], ctx)) : Math.log(x), true);
    }),
    pow: F('pow', (args, ctx) => { argCount('pow', args, 2, 2, ctx); return mkNum(Math.pow(num('pow', args[0], ctx), num('pow', args[1], ctx)), true); }),
    hypot: F('hypot', (args, ctx) => mkNum(Math.hypot(...args.map(a => num('hypot', a, ctx))), true)),
    isqrt: F('isqrt', (args, ctx) => {
      argCount('isqrt', args, 1, 1, ctx);
      if (!isIntLike(args[0]) || args[0] < 0) throw fail(ctx, 'math.isqrt: нужно целое неотрицательное число');
      return Math.floor(Math.sqrt(+args[0]));
    }),
    factorial: F('factorial', (args, ctx) => {
      argCount('factorial', args, 1, 1, ctx);
      if (!isIntLike(args[0]) || args[0] < 0) throw fail(ctx, 'math.factorial: нужно целое неотрицательное число');
      let r = 1;
      for (let i = 2; i <= +args[0]; i++) r *= i;
      return r;
    }),
    gcd: F('gcd', (args, ctx) => {
      let [a, b] = args.map(v => { if (!isIntLike(v)) throw fail(ctx, 'math.gcd: нужны целые числа'); return Math.abs(+v); });
      while (b) [a, b] = [b, a % b];
      return a || 0;
    })
  };
  // random с зерном: random.seed(1) — одинаковые числа при каждом запуске (удобно для проверки)
  const rnd = ctx => {
    if (!ctx.rng) return Math.random();
    let t = (ctx.rng += 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const intArg = (name, v, ctx) => { if (!isIntLike(v)) throw fail(ctx, name + '(): нужны целые числа'); return +v; };
  const RANDOM = {
    seed: F('seed', (args, ctx) => { argCount('seed', args, 0, 1, ctx); ctx.rng = args.length ? (Math.abs(Math.floor(num('seed', args[0], ctx))) || 1) : 0; return null; }),
    random: F('random', (args, ctx) => { argCount('random', args, 0, 0, ctx); return new PyFloat(rnd(ctx)); }),
    randint: F('randint', (args, ctx) => {
      argCount('randint', args, 2, 2, ctx);
      const a = intArg('randint', args[0], ctx), b = intArg('randint', args[1], ctx);
      if (a > b) throw fail(ctx, 'randint(a, b): a должно быть не больше b');
      return a + Math.floor(rnd(ctx) * (b - a + 1));
    }),
    randrange: F('randrange', (args, ctx) => {
      argCount('randrange', args, 1, 2, ctx);
      const [a, b] = args.length === 1 ? [0, intArg('randrange', args[0], ctx)] : [intArg('randrange', args[0], ctx), intArg('randrange', args[1], ctx)];
      if (a >= b) throw fail(ctx, 'randrange: пустой диапазон');
      return a + Math.floor(rnd(ctx) * (b - a));
    }),
    uniform: F('uniform', (args, ctx) => { argCount('uniform', args, 2, 2, ctx); const a = num('uniform', args[0], ctx), b = num('uniform', args[1], ctx); return new PyFloat(a + rnd(ctx) * (b - a)); }),
    choice: F('choice', (args, ctx) => {
      argCount('choice', args, 1, 1, ctx);
      const a = Array.from(seqOf(args[0], ctx));
      if (!a.length) throw fail(ctx, 'choice: последовательность пустая');
      return a[Math.floor(rnd(ctx) * a.length)];
    }),
    shuffle: F('shuffle', (args, ctx) => {
      argCount('shuffle', args, 1, 1, ctx);
      const a = args[0];
      if (!Array.isArray(a)) throw fail(ctx, 'shuffle перемешивает только список');
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(ctx) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return null;
    })
  };
  // ---------------------------------------------------------------- datetime: date, datetime, timedelta
  const DAY = 86400000;
  const pad2 = n => String(n).padStart(2, '0');
  class PyDelta {
    constructor(ms) { this.pyType = 'timedelta'; this.ms = ms; }
    get days() { return Math.floor(this.ms / DAY); }
    pyStr() {
      const d = this.days, rest = this.ms - d * DAY, h = Math.floor(rest / 3600000), mi = Math.floor(rest % 3600000 / 60000), se = Math.floor(rest % 60000 / 1000);
      return (d ? d + (Math.abs(d) === 1 ? ' day, ' : ' days, ') : '') + h + ':' + pad2(mi) + ':' + pad2(se);
    }
    pyRepr() { return 'datetime.timedelta(days=' + this.days + ')'; }
    pyEq(b) { return b instanceof PyDelta && b.ms === this.ms; }
    pyCmp() { return this.ms; }
    pyOp(op, b) {
      if (b instanceof PyDelta && op === '+') return new PyDelta(this.ms + b.ms);
      if (b instanceof PyDelta && op === '-') return new PyDelta(this.ms - b.ms);
      return undefined;
    }
    getattr(name) {
      if (name === 'days') return this.days;
      if (name === 'seconds') return Math.floor((this.ms - this.days * DAY) / 1000);
      if (name === 'total_seconds') return B(name, () => new PyFloat(this.ms / 1000));
      return undefined;
    }
  }
  class PyDate {
    constructor(d, withTime) { this.pyType = withTime ? 'datetime' : 'date'; this.d = d; this.t = !!withTime; }
    pyStr() {
      const d = this.d, s = d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
      return this.t ? s + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds()) : s;
    }
    pyRepr() {
      const d = this.d;
      return 'datetime.' + this.pyType + '(' + [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()].concat(this.t ? [d.getUTCHours(), d.getUTCMinutes()] : []).join(', ') + ')';
    }
    pyEq(b) { return b instanceof PyDate && b.d.getTime() === this.d.getTime(); }
    pyCmp() { return this.d.getTime(); }
    pyOp(op, b) {
      if (b instanceof PyDelta && (op === '+' || op === '-')) return new PyDate(new Date(this.d.getTime() + (op === '+' ? b.ms : -b.ms)), this.t);
      if (b instanceof PyDate && op === '-') return new PyDelta(this.d.getTime() - b.d.getTime());
      return undefined;
    }
    getattr(name, ctx) {
      const d = this.d;
      switch (name) {
        case 'year': return d.getUTCFullYear();
        case 'month': return d.getUTCMonth() + 1;
        case 'day': return d.getUTCDate();
        case 'hour': return d.getUTCHours();
        case 'minute': return d.getUTCMinutes();
        case 'second': return d.getUTCSeconds();
        case 'weekday': return B(name, () => (d.getUTCDay() + 6) % 7);
        case 'isoweekday': return B(name, () => d.getUTCDay() || 7);
        case 'isoformat': return B(name, () => this.pyStr().replace(' ', 'T'));
        case 'date': return B(name, () => new PyDate(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())), false));
        case 'strftime': return B(name, (args, kw, cx) => {
          const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
          return str(args[0]).replace(/%([dmYyHMSBAj%])/g, (m, c) => ({
            d: pad2(d.getUTCDate()), m: pad2(d.getUTCMonth() + 1), Y: String(d.getUTCFullYear()), y: pad2(d.getUTCFullYear() % 100),
            H: pad2(d.getUTCHours()), M: pad2(d.getUTCMinutes()), S: pad2(d.getUTCSeconds()), B: MON[d.getUTCMonth()], A: WD[(d.getUTCDay() + 6) % 7],
            j: String(Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY) + 1).padStart(3, '0'), '%': '%'
          })[c]);
        });
      }
      return undefined;
    }
  }
  function mkDate(args, ctx, withTime) {
    const n = withTime ? [3, 6] : [3, 3];
    argCount(withTime ? 'datetime' : 'date', args, n[0], n[1], ctx);
    const v = args.map(a => { if (!isIntLike(a)) throw fail(ctx, 'дата задаётся целыми числами: date(2027, 1, 15)'); return +a; });
    const [y, mo, d, h = 0, mi = 0, se = 0] = v;
    const dt = new Date(Date.UTC(y, mo - 1, d, h, mi, se));
    if (mo < 1 || mo > 12 || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) throw fail(ctx, 'такой даты не существует: ' + v.slice(0, 3).join('.'), 'ValueError');
    return new PyDate(dt, withTime);
  }
  const nowUTC = withTime => { const n = new Date(); return new PyDate(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), withTime ? n.getHours() : 0, withTime ? n.getMinutes() : 0, withTime ? n.getSeconds() : 0)), withTime); };
  const dateF = B('date', (args, kw, ctx) => { noKw('date', kw, ctx); return mkDate(args, ctx, false); });
  dateF.attrs = { today: B('today', () => nowUTC(false)) };
  const datetimeF = B('datetime', (args, kw, ctx) => { noKw('datetime', kw, ctx); return mkDate(args, ctx, true); });
  datetimeF.attrs = { now: B('now', () => nowUTC(true)), today: B('today', () => nowUTC(true)) };
  const timedeltaF = B('timedelta', (args, kw, ctx) => {
    for (const k of Object.keys(kw)) if (!['days', 'hours', 'minutes', 'seconds', 'weeks'].includes(k)) throw fail(ctx, 'timedelta() не знает параметра ' + k);
    const g = k => (kw[k] === undefined ? 0 : numVal(kw[k]));
    const days = (args.length ? numVal(args[0]) : 0) + g('days') + 7 * g('weeks');
    return new PyDelta(days * DAY + g('hours') * 3600000 + g('minutes') * 60000 + g('seconds') * 1000);
  });
  // ---------------------------------------------------------------- tkinter (учебная модель без настоящего окна)
  // Виджеты запоминают настройки; окно рисует страница урока (js/course.js) по ctx.tk.root,
  // нажатие кнопки вызывает её command уже после выполнения программы.
  class TkWidget {
    constructor(kind, parent, kw, ctx) {
      this.pyType = kind; this.kind = kind; this.parent = parent; this.opts = {}; this.children = []; this.value = ''; this.place = null;
      this.ctx = ctx;
      this.config(kw);
      if (parent && parent.children) parent.children.push(this);
    }
    config(kw) {
      for (const k of Object.keys(kw)) {
        if (!['text', 'command', 'bg', 'fg', 'font', 'width', 'height', 'background', 'foreground', 'padx', 'pady', 'justify', 'state', 'relief', 'show', 'textvariable'].includes(k)) throw fail(this.ctx, this.kind + ' не знает параметра ' + k, 'TypeError');
        this.opts[k === 'background' ? 'bg' : k === 'foreground' ? 'fg' : k] = kw[k];
      }
    }
    pyRepr() { return '<' + this.kind + '>'; }
    getattr(name, ctx) {
      const w = this;
      const m = fn => B(name, (args, kw, cx) => fn(args, kw, cx));
      const layout = how => m((args, kw) => { w.place = { how, kw: Object.fromEntries(Object.entries(kw).map(([k, v]) => [k, toJS(v)])) }; return null; });
      switch (name) {
        case 'pack': return layout('pack');
        case 'grid': return layout('grid');
        case 'config': case 'configure': return m((args, kw) => { w.config(kw); return null; });
        case 'get':
          if (w.kind !== 'Entry') break;
          return m(() => w.value);
        case 'insert':
          if (w.kind !== 'Entry') break;
          return m((args, kw, cx) => { const i = args[0] === 'end' ? w.value.length : +args[0]; w.value = w.value.slice(0, i) + str(args[1], cx) + w.value.slice(i); return null; });
        case 'delete':
          if (w.kind !== 'Entry') break;
          return m(args => { const a = args[0] === 'end' ? w.value.length : +args[0], b = args.length > 1 ? (args[1] === 'end' ? w.value.length : +args[1]) : a + 1; w.value = w.value.slice(0, a) + w.value.slice(b); return null; });
        case 'title': if (w.kind === 'Tk') return m(args => { w.opts.title = str(args[0]); return null; }); break;
        case 'geometry': if (w.kind === 'Tk') return m(args => { w.opts.geometry = str(args[0]); return null; }); break;
        case 'resizable': case 'focus': case 'focus_set': return m(() => null);
        case 'mainloop': return m((args, kw, cx) => { cx.tk.ran = true; return null; });
        case 'destroy': return m((args, kw, cx) => { if (w.kind === 'Tk') cx.tk.closed = true; return null; });
        case 'cget': return m(args => (w.opts[str(args[0])] !== undefined ? w.opts[str(args[0])] : ''));
      }
      if (name in w.opts) return w.opts[name];
      return undefined;
    }
  }
  function tkModule(ctx) {
    if (!ctx.tk) ctx.tk = { root: null, ran: false, closed: false, messages: [] };
    const widget = kind => B(kind, (args, kw, cx) => {
      if (kind === 'Tk') {
        if (cx.tk.root) throw fail(cx, 'окно Tk() создают один раз', 'RuntimeError');
        cx.tk.root = new TkWidget('Tk', null, {}, cx);
        return cx.tk.root;
      }
      const parent = args[0];
      if (!(parent instanceof TkWidget)) throw fail(cx, kind + '(окно, ...) — первым аргументом передают окно, например ' + kind + '(root, text="…")', 'TypeError');
      return new TkWidget(kind, parent, kw, cx);
    });
    const say = kind => B(kind, (args, kw, cx) => { cx.tk.messages.push({ kind, title: str(args[0] || ''), text: str(args[1] || '') }); cx.out.push('[' + kind + '] ' + str(args[1] || '') + '\n'); return kind.startsWith('ask') ? true : 'ok'; });
    const messagebox = new PyModule('tkinter.messagebox', { showinfo: say('showinfo'), showwarning: say('showwarning'), showerror: say('showerror'), askyesno: say('askyesno') });
    const attrs = { Tk: widget('Tk'), Label: widget('Label'), Button: widget('Button'), Entry: widget('Entry'), Frame: widget('Frame'), messagebox, END: 'end', LEFT: 'left', RIGHT: 'right', TOP: 'top', BOTTOM: 'bottom', W: 'w', E: 'e', N: 'n', S: 's', X: 'x', Y: 'y', BOTH: 'both' };
    return new PyModule('tkinter', attrs);
  }

  // ---------------------------------------------------------------- flask (учебная модель веб-сервера)
  // app.route регистрирует страницы; страница урока (js/course.js) открывает их в «мини-браузере» через Py.flaskRequest
  function flaskModule(ctx) {
    if (!ctx.flask) ctx.flask = { routes: [], ran: false, request: null };
    const F = ctx.flask;
    const app = {
      pyType: 'Flask', pyRepr: () => '<Flask app>',
      getattr(name) {
        if (name === 'route') return B('route', (args, kw, cx) => {
          const path = str(args[0]);
          return B('decorator', ([fn]) => { F.routes.push({ path, fn }); return fn; });
        });
        if (name === 'run') return B('run', () => { F.ran = true; return null; });
        return undefined;
      }
    };
    const dictOf = obj => { const d = new PyDict(); Object.keys(obj).forEach(k => d.m.set(keyOf(k), [k, obj[k]])); return d; };
    const request = {
      pyType: 'Request', pyRepr: () => '<Request>',
      getattr(name) {
        const r = F.request || { args: {}, path: '/', method: 'GET' };
        if (name === 'args' || name === 'form') return dictOf(name === 'args' ? r.args : r.form || {});
        if (name === 'path') return r.path;
        if (name === 'method') return r.method;
        return undefined;
      }
    };
    return new PyModule('flask', {
      Flask: B('Flask', () => app),
      request,
      render_template_string: B('render_template_string', (args, kw, cx) => renderTemplate(str(args[0]), kw, cx)),
      redirect: B('redirect', args => ({ pyType: 'Redirect', to: str(args[0]), pyRepr: () => '<Redirect>' })),
      jsonify: B('jsonify', (args, kw, cx) => JSON.stringify(toJSON(args.length ? args[0] : dictOf(kw)), null, 2)),
      escape: B('escape', args => String(str(args[0])).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])))
    });
  }
  function toJSON(v) {
    if (v instanceof PyDict) { const o = {}; v.m.forEach(e => { o[str(e[0])] = toJSON(e[1]); }); return o; }
    if (Array.isArray(v)) return v.map(toJSON);
    if (v instanceof PyTuple) return v.items.map(toJSON);
    if (v instanceof PyFloat) return v.v;
    return v;
  }
  // шаблоны: {{ выражение }}, {% for x in список %}…{% endfor %}, {% if условие %}…{% else %}…{% endif %}
  function renderTemplate(tpl, vars, ctx) {
    const scope = Object.create(ctx.globals);
    Object.keys(vars).forEach(k => { scope[k] = vars[k]; });
    const toks = tpl.split(/({{[\s\S]*?}}|{%[\s\S]*?%})/);
    let i = 0;
    const evalIn = (src, sc) => {
      const p = new Parser(tokenize(src.trim()));
      const e = p.expr();
      const saved = ctx.vars; ctx.vars = sc;
      try { return evaluate(e, ctx); } finally { ctx.vars = saved; }
    };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function block(sc, stopAt) {
      let out = '';
      while (i < toks.length) {
        const tk = toks[i];
        if (tk.startsWith('{{')) { out += esc(str(evalIn(tk.slice(2, -2), sc), ctx)); i++; continue; }
        if (tk.startsWith('{%')) {
          const cmd = tk.slice(2, -2).trim();
          if (stopAt.some(s => cmd === s || cmd.startsWith(s + ' '))) return out;
          i++;
          let m;
          if ((m = /^for\s+(\w+)\s+in\s+([\s\S]+)$/.exec(cmd))) {
            const items = Array.from(seqOf(evalIn(m[2], sc), ctx));
            const start = i;
            if (!items.length) { block(sc, ['endfor']); }
            items.forEach(x => { i = start; const s2 = Object.create(sc); s2[m[1]] = x; out += block(s2, ['endfor']); });
            i++;
            continue;
          }
          if ((m = /^if\s+([\s\S]+)$/.exec(cmd))) {
            const yes = truthy(evalIn(m[1], sc));
            const a = block(sc, ['else', 'endif']);
            let b = '';
            if (toks[i] && toks[i].slice(2, -2).trim() === 'else') { i++; b = block(sc, ['endif']); }
            i++;
            out += yes ? a : b;
            continue;
          }
          throw fail(ctx, 'в шаблоне непонятная команда {% ' + cmd + ' %}');
        }
        out += tk; i++;
      }
      return out;
    }
    return block(scope, []);
  }
  // запрос к учебному серверу: путь → ответ (HTML-текст)
  function flaskRequest(ctx, url) {
    const F = ctx.flask;
    if (!F) return { status: 500, body: 'В программе нет app = Flask(__name__)' };
    const [path, qs] = url.split('?');
    const args = {};
    (qs || '').split('&').filter(Boolean).forEach(p => { const [k, v] = p.split('='); args[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' ')); });
    for (const r of F.routes) {
      const names = [];
      const re = new RegExp('^' + r.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/<(?:(int|string):)?(\w+)>/g, (m, type, n) => { names.push([n, type]); return type === 'int' ? '(\\d+)' : '([^/]+)'; }) + '$');
      const m = re.exec(path);
      if (!m) continue;
      const kw = {};
      names.forEach(([n, type], k) => { kw[n] = type === 'int' ? +m[k + 1] : decodeURIComponent(m[k + 1]); });
      F.request = { path, args, method: 'GET' };
      ctx.steps = 0;
      try {
        const res = r.fn.fn([], kw, ctx);
        if (res && res.pyType === 'Redirect') return flaskRequest(ctx, res.to);
        return { status: 200, body: res === null ? '' : str(res, ctx) };
      } catch (e) {
        return { status: 500, body: 'Ошибка на сервере: ' + (e.message || e) };
      } finally { F.request = null; }
    }
    return { status: 404, body: 'Страница ' + path + ' не найдена (404)' };
  }

  // ---------------------------------------------------------------- sqlite3 на учебном SQL (js/sql.js)
  function sqliteModule(ctx) {
    if (typeof SQL === 'undefined') throw fail(ctx, 'база данных недоступна');
    if (!ctx.sqlite) ctx.sqlite = {};
    const fromSql = v => (v === null || v === undefined ? null : typeof v === 'number' ? (Number.isInteger(v) ? v : new PyFloat(v)) : v);
    const lit = (v, cx) => {
      if (v === null) return 'NULL';
      if (isNum(v)) return String(numVal(v));
      if (typeof v === 'string') return "'" + v.replace(/'/g, "''") + "'";
      throw fail(cx, 'в запрос можно подставлять числа, строки и None', 'TypeError');
    };
    // ? в запросе заменяем значениями — безопасно, как параметризованный запрос
    const bind = (q, params, cx) => {
      const vals = params === undefined ? [] : Array.from(seqOf(params, cx));
      let k = 0;
      const out = q.replace(/'(?:[^']|'')*'|\?/g, m => (m === '?' ? (k < vals.length ? lit(vals[k++], cx) : (() => { throw fail(cx, 'в запросе больше знаков ?, чем значений', 'TypeError'); })()) : m));
      if (k !== vals.length) throw fail(cx, 'значений больше, чем знаков ? в запросе', 'TypeError');
      return out;
    };
    function cursor(db) {
      const cur = { pyType: 'Cursor', rows: [], pos: 0, lastrowid: null, pyRepr: () => '<Cursor>' };
      const exec = (q, params, cx) => {
        let res;
        try { res = SQL.run(bind(str(q), params, cx), db); } catch (e) { throw fail(cx, 'SQL: ' + e.message, 'OperationalError'); }
        cur.rows = res.rows ? res.rows.map(r => new PyTuple(r.map(fromSql))) : [];
        cur.pos = 0;
        if (res.lastId !== undefined) cur.lastrowid = res.lastId;
        return cur;
      };
      cur.exec = exec;
      cur.getattr = name => {
        switch (name) {
          case 'execute': return B('execute', (args, kw, cx) => exec(args[0], args[1], cx));
          case 'executemany': return B('executemany', (args, kw, cx) => { Array.from(seqOf(args[1], cx)).forEach(p => exec(args[0], p, cx)); return cur; });
          case 'fetchall': return B('fetchall', () => { const r = cur.rows.slice(cur.pos); cur.pos = cur.rows.length; return r; });
          case 'fetchone': return B('fetchone', () => (cur.pos < cur.rows.length ? cur.rows[cur.pos++] : null));
          case 'lastrowid': return cur.lastrowid;
          case 'close': return B('close', () => null);
        }
        return undefined;
      };
      cur.pyIter = () => { const r = cur.rows.slice(cur.pos); cur.pos = cur.rows.length; return r; };
      return cur;
    }
    const connect = B('connect', (args, kw, cx) => {
      const name = str(args[0] || ':memory:');
      const db = name === ':memory:' ? {} : (cx.sqlite[name] = cx.sqlite[name] || {});
      const conn = {
        pyType: 'Connection', pyRepr: () => '<Connection>',
        getattr(n) {
          switch (n) {
            case 'cursor': return B('cursor', () => cursor(db));
            case 'execute': return B('execute', (a, k, c) => cursor(db).exec(a[0], a[1], c));
            case 'commit': case 'close': case 'rollback': return B(n, () => null);
          }
          return undefined;
        }
      };
      return conn;
    });
    return new PyModule('sqlite3', { connect });
  }

  const MODULES = {
    math: new PyModule('math', MATH), random: new PyModule('random', RANDOM),
    datetime: new PyModule('datetime', { date: dateF, datetime: datetimeF, timedelta: timedeltaF })
  };
  // turtle — когда программа запущена «черепашкой» (её команды переданы в builtins): import turtle; t = turtle.Turtle()
  const TURTLE_CMDS = ['forward', 'back', 'left', 'right', 'color', 'pen_up', 'pen_down', 'circle', 'goto', 'setheading', 'speed', 'hideturtle', 'showturtle', 'shape', 'done', 'pensize',
    'fd', 'bk', 'backward', 'lt', 'rt', 'penup', 'pu', 'up', 'pendown', 'pd', 'down', 'pencolor', 'ht', 'mainloop', 'exitonclick'];
  function turtleModule(ctx) {
    const attrs = {};
    TURTLE_CMDS.forEach(n => { if (ctx.builtins[n]) attrs[n] = ctx.builtins[n]; });
    const pen = { pyType: 'Turtle', pyRepr: () => '<Turtle>', getattr: n => attrs[n] || (n === 'bgcolor' || n === 'title' ? B(n, () => null) : undefined) };
    attrs.Turtle = B('Turtle', () => pen);
    attrs.Pen = attrs.Turtle;
    attrs.Screen = B('Screen', () => ({ pyType: 'Screen', pyRepr: () => '<Screen>', getattr: n => B(n, () => null) }));
    attrs.bgcolor = B('bgcolor', () => null);
    attrs.title = B('title', () => null);
    return new PyModule('turtle', attrs);
  }
  function getModule(name, ctx) {
    if (name === 'turtle' && ctx.builtins.forward) return turtleModule(ctx);
    if (name === 'turtle') throw fail(ctx, 'модуль turtle рисует в окне «черепашки» — запустите программу в игре «Черепашка» или в примере урока с рисунком');
    if (name === 'tkinter') return tkModule(ctx);
    if (name === 'flask') return flaskModule(ctx);
    if (name === 'sqlite3') return sqliteModule(ctx);
    if (!MODULES[name]) throw fail(ctx, 'модуль ' + name + ' в тренажёре недоступен — есть math, random, datetime, turtle и tkinter');
    return MODULES[name];
  }
  function moduleAttr(mod, name, ctx) {
    if (!(name in mod.attrs)) throw fail(ctx, 'в модуле ' + mod.name + ' нет ' + name);
    return mod.attrs[name];
  }
  // вызов функции модуля на верхнем уровне строки — как обычной функции
  function prepModule(e, ctx) {
    if (e.fn.obj.k !== 'name') return false;
    try { return lookup(e.fn.obj.v, ctx, false) instanceof PyModule; } catch (err) { return false; }
  }

  // ---------------------------------------------------------------- публичный API
  function steps(code, opts) {
    const ctx = makeCtx(opts);
    function* gen() {
      const ast = parse(code);
      yield* execBlock(ast, ctx);
      return { output: ctx.out.join('') };
    }
    const g = gen();
    g.ctx = ctx;
    return g;
  }

  function run(code, opts) {
    opts = opts || {};
    const g = steps(code, Object.assign({}, opts, { snap: !!opts.trace }));
    const trace = g.ctx.trace || [];
    const result = (ok, err) => ({
      ok,
      output: g.ctx.out.join(''),
      error: err ? err.message : null,
      errorLine: err ? err.line : null,
      steps: g.ctx.steps,
      vars: snapshot(g.ctx),
      files: Object.assign({}, g.ctx.files),
      ctx: g.ctx,
      errorType: err ? err.type : null,
      trace
    });
    try {
      let r;
      while (!(r = g.next()).done);
      return result(true, null);
    } catch (e) {
      return result(false, e instanceof PyError ? e : new PyError('внутренняя ошибка интерпретатора: ' + e.message));
    }
  }

  function evalExpr(expr, vars, opts) {
    const ctx = makeCtx(Object.assign({}, opts, { vars }));
    const p = new Parser(tokenize(expr));
    const e = p.expr();
    if (p.peek().t !== 'nl' && p.peek().t !== 'eof') throw p.err('лишние символы в конце выражения');
    return evaluate(e, ctx);
  }

  function check(code) {
    try { parse(code); return null; }
    catch (e) { return { msg: e.message, line: e.line }; }
  }

  root.Py = {
    run, steps, evalExpr, check, parse, tokenize, flaskRequest,
    repr, str, truthy, typeName, toJS, fromJS,
    PyError, PyFloat, PyTuple, PyRange, PyDict, PySet, PyClass, PyObject,
    // сравнить выводы без учёта пробелов в конце строк и пустых строк в конце
    sameOutput(a, b) {
      const norm = s => String(s).replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
      return norm(a) === norm(b);
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Py;
})(typeof window !== 'undefined' ? window : globalThis);
