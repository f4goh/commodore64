// The to-do list of an EMUL8R BASIC program or project: tasks with subtasks, in groups, as in
// AMULET Developer Edition and Amiga Dev Machine. It's saved in the program's own file, as
// comment lines the compiler (and older versions of the editor) pass over:
//
//   '@todo - [ ] Draw the title picture
//   '@todo   - [x] a subtask, ticked
//   '@todo # Player                         a group; the tasks after it are in it (#- when folded)
//
// In a project (.ubp) they're above the first script, in a program (.ub) at its end; the editor
// takes them out of the text it shows. Pure TypeScript (no DOM): tested in tools/todotest.ts.






export const TODO_CHARS = 200, GROUP_CHARS = 40;
const FORMAT = 'EMUL8R_BASIC_TODO';

export const emptyTodo = ()=> ({ items: [], groups: [] });
export const isEmptyTodo = (t)=> !t || (!t.items.length && !t.groups.length);
const oneLine = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '');
export const todoText = (v) => oneLine(v, TODO_CHARS);
export const groupName = (v) => oneLine(v, GROUP_CHARS);

/** A tidy copy of a list from a file or the settings: what's wrong is left out, a task's missing group is made. */
export function cleanTodo(items, groups){
  const out = emptyTodo(), arr = (v) => (Array.isArray(v) ? v : []);
  const add = (name, closed) => { if (name && !out.groups.some((g) => g.name === name)) out.groups.push(closed ? { name, closed } : { name }); };
  for (const g of arr(groups)) add(groupName(g?.name), g?.closed === true || g?.closed === 1);
  const task = (t)=> { const text = todoText(t?.text); return text ? { text, ...(t.done === true || t.done === 1 ? { done: true } : {}) } : null; };
  for (const t of arr(items)) {
    const item= task(t);
    if (!item) continue;
    const subs = arr(t.subs).map(task).filter((x)=> !!x), group = groupName(t.group);
    if (subs.length) item.subs = subs;
    if (group) { add(group, false); item.group = group; }
    out.items.push(item);
  }
  return out;
}
export const copyTodo = (t) => cleanTodo(t.items, t.groups);

// ------------------------------------------------------------- in the program's file
const LINE = /^'@todo(?: {1}- \[( |x)\] (.+)| {3}- \[( |x)\] (.+)| #(-?) (.+))$/;

export function todoLines(t){
  if (!t) return [];
  const out= [], box = (x) => `- [${x.done ? 'x' : ' '}] ${x.text}`;
  const put = (group) => { for (const i of t.items) if (i.group === group) { out.push(`'@todo ${box(i)}`); for (const s of i.subs ?? []) out.push(`'@todo   ${box(s)}`); } };
  put();
  for (const g of t.groups) { out.push(`'@todo #${g.closed ? '-' : ''} ${g.name}`); put(g.name); }
  return out;
}

export function parseTodoLines(lines){
  const items= [], groups= [];
  let group;
  for (const l of lines) {
    const m = LINE.exec(l);
    if (!m) continue;
    if (m[2]) items.push({ text: m[2], done: m[1] === 'x', ...(group ? { group } : {}) });
    else if (m[4]) { const it = items[items.length - 1]; if (it) (it.subs ??= []).push({ text: m[4], done: m[3] === 'x' }); }
    else { group = groupName(m[6]); groups.push({ name: group, closed: m[5] === '-' }); }
  }
  return cleanTodo(items, groups);
}

/** A program file's text without the to-do lines at its end, and the list in them. */
export function splitTodo(file){
  const lines = file.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  let at = lines.length;
  while (at > 0 && LINE.test(lines[at - 1])) at--;
  if (at === lines.length) return { text: file, todo: emptyTodo() };
  return { text: at ? lines.slice(0, at).join('\n') + '\n' : '', todo: parseTodoLines(lines.slice(at)) };
}

export function joinTodo(text, todo){
  const l = todoLines(todo);
  return l.length ? `${text}${!text || text.endsWith('\n') ? '' : '\n'}${l.join('\n')}\n` : text;
}

// ------------------------------------------------------------- a file of its own
export const writeTodoFile = (t) => JSON.stringify({ format: FORMAT, version: 1, todos: t.items, groups: t.groups }, null, 1) + '\n';

/**
 * A list from a file: our own, Amiga Dev Machine's or C64 Dev Machine's (a to-do file or a whole
 * project), or an EMUL8R BASIC program or project. Throws with the reason.
 */
export function readTodoFile(name, text){
  text = text.replace(/^\uFEFF/, '').replace(/\0+$/, '').replace(/\r\n?/g, '\n');
  if (/\.(ub|ubp)$/i.test(name)) {
    const t = parseTodoLines(text.split('\n'));
    if (isEmptyTodo(t)) throw new Error(`${name} has no to-do list in it`);
    return t;
  }
  let d;
  try { d = JSON.parse(text); } catch { throw new Error(`${name} isn't a to-do list`); }
  // C64 Dev Machine: groups that hold their tasks (what's finished is in a history, left out here)
  if (d?.todo && Array.isArray(d.todo.groups)) {
    const gs= d.todo.groups;
    return cleanTodo(gs.flatMap((g) => (Array.isArray(g?.items) ? g.items : []).map((i) => ({ text: typeof i === 'string' ? i : i?.text, group: g?.name }))),
      gs.filter((g) => g?.items?.length || g?.name !== 'GENERAL').map((g) => ({ name: g?.name, closed: g?.collapsed })));
  }
  if (Array.isArray(d?.todos)) return cleanTodo(d.todos, d.groups ?? d.todo_groups);
  throw new Error(`${name} has no to-do list in it`);
}

/** Add another list's tasks: groups of the same name join up, a task already there isn't added twice. */
export function mergeTodo(t, more){
  const out = copyTodo(t), add = copyTodo(more);
  for (const g of add.groups) if (!out.groups.some((x) => x.name === g.name)) out.groups.push(g);
  for (const i of add.items) {
    const same = out.items.find((x) => x.text === i.text && x.group === i.group);
    if (!same) { out.items.push(i); continue; }
    for (const s of i.subs ?? []) if (!same.subs?.some((x) => x.text === s.text)) (same.subs ??= []).push(s);
  }
  return out;
}

// ------------------------------------------------------------- changes
/** open, total: tasks and subtasks; clearable: how many "Clear ticked" takes away. */
export function todoCounts(t){
  let open = 0, total = 0, clearable = 0;
  for (const i of t.items) {
    const left = (i.subs ?? []).filter((s) => !s.done).length, n = i.subs?.length ?? 0;
    total += 1 + n; open += (i.done ? 0 : 1) + left;
    clearable += n - left + (i.done && !left ? 1 : 0);
  }
  return { open, total, clearable };
}

/** Ticked tasks and subtasks go; a ticked task with subtasks still open stays with just those. */
export function clearTicked(t){
  t.items = t.items.filter((i) => {
    const left = (i.subs ?? []).filter((s) => !s.done);
    if (i.done && !left.length) return false;
    if (left.length) i.subs = left; else delete i.subs;
    return true;
  });
}

/** Move a task into a group (undefined: on its own), before or after another, or to the end. */
export function moveTodo(t, item, group, target, after){
  if (item === target) return;
  t.items = t.items.filter((x) => x !== item);
  if (group) item.group = group; else delete item.group;
  const at = target ? t.items.indexOf(target) : -1;
  t.items.splice(at < 0 ? t.items.length : after ? at + 1 : at, 0, item);
  const g = t.groups.find((x) => x.name === group);
  if (g) delete g.closed;
}

export function moveGroup(t, g, target, after){
  if (g === target) return;
  t.groups = t.groups.filter((x) => x !== g);
  t.groups.splice(t.groups.indexOf(target) + (after ? 1 : 0), 0, g);
}

export function renameGroup(t, g, name){
  for (const i of t.items) if (i.group === g.name) i.group = name;
  g.name = name;
}

/** The group goes; its tasks stay, on their own. */
export function removeGroup(t, g){
  t.groups = t.groups.filter((x) => x !== g);
  for (const i of t.items) if (i.group === g.name) delete i.group;
}

/** 1 = i, 2 = ii, ... */
export function roman(n){
  let out = '';
  for (const [v, s] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] ) while (n >= v) { out += s; n -= v; }
  return out;
}
