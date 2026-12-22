// Compiles the pixel loops of kernels.ts to C. usage: compile.mjs <in.ts> <out.c>
//
// The language is TypeScript with whole numbers and doubles, typed arrays, and no objects:
//   types       i32, f64, and the typed arrays
//   statements  const, let, for, if, continue, break, return, assignment
//   expressions arithmetic, comparison, &&, ||, !, ?:, | & ^ << >>, Math.{floor,round,min,max,sqrt,abs}, calls
// Anything else is an error with its line, never a guess. The C gives the same bits as JavaScript does:
// a product or sum of i32 must fit in one, division is always f64, and storing into an array rounds,
// wraps or clamps as that array does.
import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';

const K = ts.SyntaxKind;
const ARRAYS = {
  Uint8Array: [
    'uint8_t',
    'i32',
    (v, t) => (t === 'i32' ? `(uint8_t)(${v})` : `(uint8_t)to_i32(${v})`),
  ],
  Uint8ClampedArray: [
    'uint8_t',
    'i32',
    (v, t) => (t === 'i32' ? `clamp_i(${v})` : `clamp_f(${v})`),
  ],
  Uint16Array: [
    'uint16_t',
    'i32',
    (v, t) => (t === 'i32' ? `(uint16_t)(${v})` : `(uint16_t)to_i32(${v})`),
  ],
  Uint32Array: ['uint32_t', 'u32', (v, t) => (t === 'u32' ? v : null)],
  Int32Array: ['int32_t', 'i32', (v, t) => (t === 'i32' ? v : `to_i32(${v})`)],
  Float32Array: ['float', 'f64', (v) => `(float)(${v})`],
  Float64Array: ['double', 'f64', (v) => `(double)(${v})`],
};
const C = { i32: 'int32_t', f64: 'double', void: 'void' };
const PRELUDE = `// Made by compile.mjs. Do not edit.
#include <math.h>
#include <stdint.h>
static inline uint8_t clamp_i(int32_t v) { return v < 0 ? 0 : v > 255 ? 255 : (uint8_t)v; }
static inline uint8_t clamp_f(double v) {
  if (!(v > 0)) return 0;
  if (v >= 255) return 255;
  int32_t n = (int32_t)v;
  double rest = v - n;
  return (uint8_t)(n + (rest > 0.5 || (rest == 0.5 && (n & 1))));
}
static inline int32_t to_i32(double v) {
  if (v >= -2147483648.0 && v <= 2147483647.0) return (int32_t)v;
  if (!isfinite(v)) return 0;
  double m = fmod(trunc(v), 4294967296.0);
  return (int32_t)(uint32_t)(int64_t)m;
}
static inline double round_js(double v) { double r = floor(v); return v - r >= 0.5 ? r + 1 : r; }
static inline int32_t min_i(int32_t a, int32_t b) { return a < b ? a : b; }
static inline int32_t max_i(int32_t a, int32_t b) { return a > b ? a : b; }
static inline double min_f(double a, double b) { return isnan(a) || isnan(b) ? NAN : a < b ? a : b; }
static inline double max_f(double a, double b) { return isnan(a) || isnan(b) ? NAN : a > b ? a : b; }
`;

export function compile(source, name = 'kernels.ts') {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.ES2022, true);
  const fail = (node, why) => {
    const { line, character } = file.getLineAndCharacterOfPosition(node.getStart());
    throw new Error(`${name}:${line + 1}:${character + 1}: ${why}: ${node.getText().slice(0, 60)}`);
  };
  const functions = new Map();
  const typeOf = (node, at) => {
    const t = node?.getText();
    if (t in C || t in ARRAYS) return t;
    return fail(at, 'needs one of the known types');
  };
  for (const f of file.statements)
    if (ts.isFunctionDeclaration(f))
      functions.set(f.name.text, {
        node: f,
        params: f.parameters.map((p) => [p.name.getText(), typeOf(p.type, p)]),
        result: typeOf(f.type, f),
      });

  let scopes = [];
  const find = (node) =>
    scopes.findLast((s) => s.has(node.text))?.get(node.text) ?? fail(node, 'unknown name');
  const as = (e, t, node) => {
    if (e.t === t) return e.c;
    if (t === 'f64' && e.t !== 'bool') return `(double)${e.c}`;
    // A parameter block holds whole numbers as doubles; naming the type is the promise that it is one.
    if (t === 'i32' && e.whole) return `(int32_t)${e.c}`;
    if (t === 'i32' && e.t === 'i32') return e.c;
    return fail(node, `is ${e.t}, not ${t}`);
  };
  const truth = (n) => {
    const e = expr(n);
    return e.t === 'bool' ? e.c : fail(n, 'is not a comparison');
  };
  /** A condition that already stands in parentheses. */
  const test = (n) =>
    truth(n).replace(/^\((.*)\)$/s, (all, inner) => {
      let depth = 0;
      for (const ch of inner) if ((depth += ch === '(' ? 1 : ch === ')' ? -1 : 0) < 0) return all;
      return inner;
    });
  const MATHS = { '+': '+', '-': '-', '*': '*', '/': '/' };
  const BITS = { '|': '|', '&': '&', '^': '^', '<<': '<<', '>>': '>>' };
  const COMPARE = { '<': '<', '<=': '<=', '>': '>', '>=': '>=', '===': '==', '!==': '!=' };

  function binary(op, a, b, node) {
    if (op in COMPARE) {
      const t = a.t === 'i32' && b.t === 'i32' ? 'i32' : 'f64';
      return { t: 'bool', c: `(${as(a, t, node)} ${COMPARE[op]} ${as(b, t, node)})` };
    }
    if (op in BITS) {
      const side = (e) => (e.t === 'i32' ? e.c : `to_i32(${as(e, 'f64', node)})`);
      return { t: 'i32', c: `(${side(a)} ${BITS[op]} ${side(b)})` };
    }
    if (!(op in MATHS)) return fail(node, `no ${op} here`);
    const t = op !== '/' && a.t === 'i32' && b.t === 'i32' ? 'i32' : 'f64';
    return { t, c: `(${as(a, t, node)} ${op} ${as(b, t, node)})` };
  }

  function expr(n) {
    if (ts.isParenthesizedExpression(n)) return expr(n.expression);
    if (ts.isNumericLiteral(n)) {
      const whole =
        Number.isInteger(Number(n.text)) &&
        !n.getText().includes('.') &&
        Math.abs(Number(n.text)) < 2 ** 31;
      return whole
        ? { t: 'i32', c: String(Number(n.text)) }
        : {
            t: 'f64',
            c: Number(n.text)
              .toString()
              .replace(/^(\d+)$/, '$1.0'),
          };
    }
    if (ts.isIdentifier(n)) return { t: find(n), c: `${n.text}_` };
    if (ts.isPrefixUnaryExpression(n)) {
      if (n.operator === K.ExclamationToken) return { t: 'bool', c: `!${truth(n.operand)}` };
      if (n.operator === K.MinusToken) {
        const e = expr(n.operand);
        return { t: e.t, c: `(-${e.c})` };
      }
    }
    if (ts.isElementAccessExpression(n)) {
      const a = expr(n.expression);
      if (!(a.t in ARRAYS)) fail(n, 'is not an array');
      return {
        t: ARRAYS[a.t][1],
        c: `${a.c}[${as(expr(n.argumentExpression), 'i32', n)}]`,
        whole: a.t === 'Float64Array',
      };
    }
    if (ts.isConditionalExpression(n)) {
      const [a, b] = [expr(n.whenTrue), expr(n.whenFalse)];
      const t = a.t === b.t ? a.t : 'f64';
      return { t, c: `(${truth(n.condition)} ? ${as(a, t, n)} : ${as(b, t, n)})` };
    }
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.getText();
      if (op === '&&' || op === '||')
        return { t: 'bool', c: `(${truth(n.left)} ${op} ${truth(n.right)})` };
      return binary(op, expr(n.left), expr(n.right), n);
    }
    if (ts.isCallExpression(n)) {
      const callee = n.expression.getText();
      const args = n.arguments.map(expr);
      const f64 = () => args.map((a) => as(a, 'f64', n)).join(', ');
      const whole = args.every((a) => a.t === 'i32');
      if (callee === 'Math.min' || callee === 'Math.max') {
        if (args.length !== 2) fail(n, 'takes two');
        const t = whole ? 'i32' : 'f64';
        return {
          t,
          c: `${callee.slice(5)}_${whole ? 'i' : 'f'}(${args.map((a) => as(a, t, n)).join(', ')})`,
        };
      }
      if (callee === 'Math.floor') return { t: 'f64', c: `floor(${f64()})` };
      if (callee === 'Math.round') return { t: 'f64', c: `round_js(${f64()})` };
      if (callee === 'Math.sqrt') return { t: 'f64', c: `sqrt(${f64()})` };
      if (callee === 'Math.abs') return { t: 'f64', c: `fabs(${f64()})` };
      const f = functions.get(callee) ?? fail(n, 'cannot be called here');
      if (f.params.length !== args.length) fail(n, `takes ${f.params.length}`);
      return {
        t: f.result,
        c: `${callee}(${args.map((a, i) => as(a, f.params[i][1], n)).join(', ')})`,
      };
    }
    return fail(n, 'is outside the language');
  }

  function store(target, op, value, node) {
    const now = expr(target);
    const v = op ? binary(op, now, value, node) : value;
    if (ts.isElementAccessExpression(target)) {
      const array = expr(target.expression).t;
      const c = ARRAYS[array][2](v.c, v.t);
      if (c === null) fail(node, `cannot put ${v.t} in ${array}`);
      return `${now.c} = ${c}`;
    }
    return `${now.c} = ${as(v, now.t, node)}`;
  }
  function effect(n) {
    if (
      ts.isPostfixUnaryExpression(n) ||
      (ts.isPrefixUnaryExpression(n) &&
        (n.operator === K.PlusPlusToken || n.operator === K.MinusMinusToken))
    )
      return store(n.operand, n.operator === K.PlusPlusToken ? '+' : '-', { t: 'i32', c: '1' }, n);
    if (ts.isBinaryExpression(n)) {
      const op = n.operatorToken.getText();
      if (/^([-+*/|&^]|<<|>>)?=$/.test(op)) return store(n.left, op.slice(0, -1), expr(n.right), n);
    }
    if (ts.isCallExpression(n)) return expr(n).c;
    return fail(n, 'does nothing');
  }
  const declare = (list) =>
    list.declarations.map((d) => {
      const value = expr(d.initializer ?? fail(d, 'needs a value'));
      const t = d.type
        ? typeOf(d.type, d)
        : value.t === 'bool'
          ? fail(d, 'needs i32 or f64')
          : value.t;
      const c = `${C[t] ?? fail(d, 'cannot be a local')} ${d.name.text}_ = ${as(value, t, d)};`;
      scopes.at(-1).set(d.name.text, t);
      return c;
    });
  const block = (n, pad) => {
    scopes.push(new Map());
    const out = ts.isBlock(n) ? n.statements.flatMap((s) => statement(s, pad)) : statement(n, pad);
    scopes.pop();
    return out;
  };

  let result = 'void';
  function statement(n, pad) {
    const line = (s) => pad + s;
    if (ts.isVariableStatement(n)) return declare(n.declarationList).map(line);
    if (ts.isExpressionStatement(n)) return [line(`${effect(n.expression)};`)];
    if (ts.isContinueStatement(n)) return [line('continue;')];
    if (ts.isBreakStatement(n)) return [line('break;')];
    if (ts.isReturnStatement(n))
      return [line(n.expression ? `return ${as(expr(n.expression), result, n)};` : 'return;')];
    if (ts.isBlock(n)) return [line('{'), ...block(n, `${pad}  `), line('}')];
    if (ts.isIfStatement(n)) {
      const out = [line(`if (${test(n.expression)}) {`), ...block(n.thenStatement, `${pad}  `)];
      if (n.elseStatement) out.push(line('} else {'), ...block(n.elseStatement, `${pad}  `));
      return [...out, line('}')];
    }
    if (ts.isForStatement(n)) {
      scopes.push(new Map());
      const first = declare(n.initializer);
      const out = [line('{'), ...first.map((s) => `${pad}  ${s}`)];
      out.push(
        `${pad}  for (; ${test(n.condition)}; ${effect(n.incrementor)}) {`,
        ...block(n.statement, `${pad}    `),
        `${pad}  }`,
        line('}'),
      );
      scopes.pop();
      return out;
    }
    return fail(n, 'is outside the language');
  }

  const out = [];
  for (const [fname, f] of functions) {
    const shown = f.node.modifiers?.some((m) => m.kind === K.ExportKeyword);
    result = f.result;
    scopes = [new Map(f.params)];
    // Two arrays of one kernel never share memory, which lets the C compiler use SIMD.
    const params = f.params.map(([p, t]) =>
      t in ARRAYS ? `${ARRAYS[t][0]} *restrict ${p}_` : `${C[t]} ${p}_`,
    );
    const head = `${shown ? '' : 'static inline '}${C[f.result]} ${shown ? 'kernel_' : ''}${fname}(${params.join(', ')})`;
    out.push(`${head} {\n${block(f.node.body, '  ').join('\n')}\n}\n`);
  }
  return PRELUDE + out.join('\n');
}

if (process.argv[1] === import.meta.filename) {
  const [from, to] = process.argv.slice(2);
  writeFileSync(to, compile(readFileSync(from, 'utf8'), from));
}
