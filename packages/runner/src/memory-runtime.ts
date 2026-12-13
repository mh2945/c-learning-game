// The part of the memory checker that runs inside the program. clang's -fsanitize=address marks every byte the
// program may use in a "shadow" (one byte for each eight) and asks it before every access. No runtime for those
// marks exists for wasm, so this is one, small and for a single thread. It is compiled once and linked into every
// checked program (compile.ts), and it reports through one import, clg_memory, which memory.ts puts into words.
// Two more tell of memory never given back: clg_taken as each of the first blocks is handed out, so that its line is
// known, and clg_leak when the program ends with some left.
//
// Besides the compiler's calls it stands in for malloc and the string functions (wasm-ld's --wrap), because the C
// library itself is not checked: strcpy past an array, or a text without its NUL given to printf, happens inside it.
// A wrapper also sees the library's own calls, so one for vsnprintf covers sprintf and snprintf, one for vfscanf
// every scanf, and those for strlen and strnlen puts and printf.
//
// Memory, from address 0: the shadow, the frames of functions whose locals are pointed to (kept for a while after
// the call, so a pointer into one is caught), the stack, the globals, the heap.

const MAX_MEMORY = 67_108_864;
const FRAME_CLASSES = 11; // frames of 64 bytes to 64 KiB, as clang numbers them
const FRAME_REGION = 131_072; // bytes a class

export const MEMORY_LAYOUT = {
  maxMemoryBytes: MAX_MEMORY,
  /** Below the stack: the shadow and the frames. */
  reservedBytes: MAX_MEMORY / 8 + FRAME_CLASSES * FRAME_REGION,
} as const;

/** The C library functions the runtime stands in for. */
export const WRAPPED_FUNCTIONS: readonly string[] = [
  ...['malloc', 'calloc', 'realloc', 'aligned_alloc', 'free'],
  ...['strlen', 'strnlen', 'strcpy', 'strncpy', 'strcat', 'strncat', 'strcmp', 'strncmp', 'memcmp', 'memchr'],
  ...['strchr', 'strrchr', 'strstr', 'strpbrk', 'strspn', 'strcspn', 'strtok'],
  ...['atoi', 'atol', 'atoll', 'atof', 'strtol', 'strtoul', 'strtoll', 'strtoull', 'strtod'],
  ...['fgets', 'vsnprintf', 'vfscanf'],
  ...['fopen', 'fclose', 'remove', 'rename', 'fflush', 'fread', 'fwrite', 'fputs', 'fputc', 'putc', 'fgetc', 'getc', 'ungetc'],
  ...['vfprintf', 'feof', 'ferror', 'clearerr', 'fseek', 'ftell', 'rewind'],
];

/** The import the runtime reports through, and the kinds of report, in the order of the C enum below. */
export const MEMORY_IMPORT = 'clg_memory';
export const TAKEN_IMPORT = 'clg_taken';
export const LEAK_IMPORT = 'clg_leak';
/** Only so many blocks are told of as they are handed out: each costs a stack trace. */
export const TRACED_BLOCKS = 500;
export const REPORT_KINDS = ['read', 'write', 'text', 'free-twice', 'free-other', 'stack', 'size', 'word', 'file'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/** What the shadow holds for bytes the program may not use (clang's values for the stack). */
export const SHADOW = {
  stackLeft: 0xf1,
  stackMiddle: 0xf2,
  stackRight: 0xf3,
  returned: 0xf5,
  scope: 0xf8,
  global: 0xf9,
  heap: 0xfa,
  freed: 0xfd,
  nothing: 0xfe,
} as const;

export const MEMORY_RUNTIME = String.raw`
#include <stdarg.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef unsigned char u8;
typedef unsigned uptr;

enum { READ, WRITE, TEXT, FREE_TWICE, FREE_OTHER, STACK, SIZE, WORD, NOT_FILE };
enum { LEFT = ${SHADOW.stackLeft}, RIGHT = ${SHADOW.stackRight}, RETURNED = ${SHADOW.returned}, SCOPE = ${SHADOW.scope},
       UNSET = 0xbe, GLOBAL = ${SHADOW.global}, HEAP = ${SHADOW.heap}, FREED = ${SHADOW.freed}, NOTHING = ${SHADOW.nothing} };
#define MEMORY_END ${MAX_MEMORY}u
#define FRAMES (MEMORY_END / 8)
#define STACK_LOW ${MEMORY_LAYOUT.reservedBytes}u
#define ALL 0xffffffffu
#define SHADOW(at) (*(volatile u8 *)((uptr)(at) >> 3))

__attribute__((import_module("env"), import_name("${MEMORY_IMPORT}")))
_Noreturn void clg_memory(int kind, uptr at, uptr start, uptr size, uptr object, uptr object_size, int shadow);
__attribute__((import_module("env"), import_name("${TAKEN_IMPORT}"))) void clg_taken(uptr number);
__attribute__((import_module("env"), import_name("${LEAK_IMPORT}"))) void clg_leak(uptr blocks, uptr bytes, uptr first);

/* ---- marks ---- */

static void mark(uptr at, uptr size, u8 value) { memset((void *)(at >> 3), value, (size + 7) >> 3); }
static void allow(uptr at, uptr size) {
  memset((void *)(at >> 3), 0, size >> 3);
  if (size & 7) SHADOW(at + size) = size & 7;
}
static int bad(uptr at) {
  if (at >= MEMORY_END) return 1;
  u8 s = SHADOW(at);
  return s != 0 && (s >= 0x80 || (at & 7) >= s);
}

extern u8 __heap_base;
static void init(void) {
  static int done;
  if (done) return;
  done = 1;
  mark(0, FRAMES, NOTHING);
  uptr heap = ((uptr)&__heap_base + 7) & ~7u;
  mark(heap, MEMORY_END - heap, NOTHING);
}

/* ---- reports ---- */

struct global { uptr at, size, marked, name, module, dynamic, location, odr; };
static struct global *globals;
static uptr global_count;

struct block { uptr size, raw, total; struct block *next, *prev; uptr state, number, library; };
enum { BEFORE = sizeof(struct block), LIVE = 0x4c495645, DEAD = 0x44454144, KEEP = 1 << 20 };
static struct block *live, *oldest, *newest;
static uptr kept, taken;
/* Above 0 what is taken belongs to the C library: while it works on a file, and before main (it copies argv). */
static int library = 1;

struct object { uptr at, size, distance; };
static void nearest(struct object *o, uptr from, uptr at, uptr size) {
  uptr distance = from < at ? at - from : from >= at + size ? from - (at + size) : 0;
  if (distance < o->distance) *o = (struct object){at, size, distance};
}
/* The variables beside a stack mark: the shadow holds 0 for eight usable bytes and 1 to 7 for a shorter end. */
static void nearest_local(struct object *o, uptr from) {
  u8 *here = (u8 *)(from >> 3);
  u8 *end = here;
  while (*end >= 0x80 && *end != LEFT) end--;
  if (*end < 0x80) {
    u8 *begin = end;
    while (begin[-1] == 0) begin--;
    nearest(o, from, (uptr)begin << 3, ((uptr)(end - begin) << 3) + (*end ? *end : 8));
  }
  u8 *begin = here;
  while (*begin >= 0x80 && *begin != RIGHT) begin++;
  if (*begin < 0x80) {
    end = begin;
    while (*end == 0) end++;
    nearest(o, from, (uptr)begin << 3, ((uptr)(end - begin) << 3) + (*end < 8 ? *end : 0));
  }
}

static _Noreturn void report(int kind, uptr at, uptr start, uptr size) {
  struct object o = {0, 0, ALL};
  int shadow = at < MEMORY_END ? SHADOW(at) : NOTHING;
  if (shadow > 0 && shadow < 8) shadow = SHADOW(at + 8);
  if (shadow == HEAP) {
    for (struct block *b = live; b; b = b->next) nearest(&o, at, (uptr)b + BEFORE, b->size);
  } else if (shadow == GLOBAL) {
    for (uptr i = 0; i < global_count; i++) nearest(&o, at, globals[i].at, globals[i].size);
  } else if (shadow >= LEFT && shadow <= RIGHT) {
    nearest_local(&o, at);
  }
  clg_memory(kind, at, start, size, o.at, o.size, shadow);
}

static void check(int kind, const void *p, uptr size) {
  uptr at = (uptr)p;
  if (size == 0) return;
  if (at < MEMORY_END && size <= MEMORY_END - at) {
    uptr k = at >> 3, last = (at + size - 1) >> 3;
    while (k <= last && *(volatile u8 *)k == 0) k++;
    if (k > last) return;
  }
  for (uptr i = 0; i < size; i++) if (bad(at + i)) report(kind, at + i, at, size);
}
/* The length of a text of at most max characters, every one of them checked. */
static uptr text(const char *s, uptr max) {
  uptr n = 0;
  for (; n < max; n++) {
    if (bad((uptr)s + n)) report(TEXT, (uptr)s + n, (uptr)s, n + 1);
    if (!s[n]) break;
  }
  return n;
}
static uptr length(const char *s) { uptr n = 0; while (s[n]) n++; return n; }

/* ---- what clang's checks call ---- */

void __asan_init(void) { init(); }
void __asan_version_mismatch_check_v8(void) {}
void __asan_handle_no_return(void) {}
void __asan_register_globals(struct global *g, uptr n) {
  init();
  globals = g;
  global_count = n;
  for (uptr i = 0; i < n; i++) { mark(g[i].at, g[i].marked, GLOBAL); allow(g[i].at, g[i].size); }
}
void __asan_unregister_globals(struct global *g, uptr n) { (void)g; (void)n; }

#define ACCESS(n) \
  void __asan_load##n(uptr at) { check(READ, (void *)at, n); } \
  void __asan_store##n(uptr at) { check(WRITE, (void *)at, n); } \
  void __asan_report_load##n(uptr at) { check(READ, (void *)at, n); report(READ, at, at, n); } \
  void __asan_report_store##n(uptr at) { check(WRITE, (void *)at, n); report(WRITE, at, at, n); }
ACCESS(1) ACCESS(2) ACCESS(4) ACCESS(8) ACCESS(16)
void __asan_loadN(uptr at, uptr n) { check(READ, (void *)at, n); }
void __asan_storeN(uptr at, uptr n) { check(WRITE, (void *)at, n); }
void __asan_report_load_n(uptr at, uptr n) { check(READ, (void *)at, n); report(READ, at, at, n); }
void __asan_report_store_n(uptr at, uptr n) { check(WRITE, (void *)at, n); report(WRITE, at, at, n); }
void *__asan_memcpy(void *to, const void *from, uptr n) { check(READ, from, n); check(WRITE, to, n); return memcpy(to, from, n); }
void *__asan_memmove(void *to, const void *from, uptr n) { check(READ, from, n); check(WRITE, to, n); return memmove(to, from, n); }
void *__asan_memset(void *to, int c, uptr n) { check(WRITE, to, n); return memset(to, c, n); }

/* The stack has no guard below it, so every function asks on entry (-finstrument-function-entry-bare). */
static void need_stack(uptr pointer) { if (pointer < STACK_LOW) clg_memory(STACK, 0, 0, 0, 0, 0, NOTHING); }
void __cyg_profile_func_enter_bare(void) {
  static int begun;
  if (!begun) { begun = 1; library = 0; } /* main is the first function of the program itself */
  need_stack((uptr)__builtin_frame_address(0));
}

/* Marks of a frame's locals. */
#define SET(x) void __asan_set_shadow_##x(uptr shadow, uptr n) { memset((void *)shadow, 0x##x, n); }
SET(00) SET(01) SET(02) SET(03) SET(04) SET(05) SET(06) SET(07) SET(f1) SET(f2) SET(f3) SET(f5) SET(f8)
void __asan_poison_stack_memory(uptr at, uptr n) { mark(at, n, SCOPE); }
void __asan_unpoison_stack_memory(uptr at, uptr n) { allow(at, n); }

/* An array of a variable size, with at least 32 bytes of its own on both sides. */
void __asan_alloca_poison(uptr at, uptr n) {
  need_stack(at - 32);
  uptr tail = (at + n + 7) & ~7u, end = ((at + n + 31) & ~31u) + 32;
  mark(at - 32, 32, LEFT);
  allow(at, n);
  mark(tail, end - tail, RIGHT);
}
void __asan_allocas_unpoison(uptr top, uptr bottom) { if (top && top < bottom) mark(top, bottom - top, 0); }

/* ---- frames of functions whose locals are pointed to ---- */

int __asan_option_detect_stack_use_after_return = 1;
static u8 in_use[${FRAME_CLASSES}][${FRAME_REGION} >> 6];
static uptr turn[${FRAME_CLASSES}];
static uptr take_frame(uptr class) {
  uptr size = 64u << class, count = ${FRAME_REGION}u / size;
  for (uptr i = 0; i < count; i++) {
    uptr k = turn[class]++ & (count - 1);
    if (in_use[class][k]) continue;
    in_use[class][k] = 1;
    uptr frame = FRAMES + class * ${FRAME_REGION}u + k * size;
    mark(frame, size, 0);
    *(u8 **)(frame + size - sizeof(u8 *)) = &in_use[class][k]; /* clang's own code frees a small frame through this */
    return frame;
  }
  return 0; /* all taken: the frame goes on the stack */
}
#define FRAME(class) \
  uptr __asan_stack_malloc_##class(uptr n) { (void)n; return take_frame(class); } \
  uptr __asan_stack_malloc_always_##class(uptr n) { (void)n; return take_frame(class); } \
  void __asan_stack_free_##class(uptr frame, uptr n) { \
    (void)n; \
    uptr size = 64u << class; \
    **(u8 **)(frame + size - sizeof(u8 *)) = 0; \
    mark(frame, size, RETURNED); \
  }
FRAME(0) FRAME(1) FRAME(2) FRAME(3) FRAME(4) FRAME(5) FRAME(6) FRAME(7) FRAME(8) FRAME(9) FRAME(10)

/* ---- malloc and free ---- */

#define STAND_IN(type, name, ...) type __real_##name(__VA_ARGS__); type __wrap_##name(__VA_ARGS__)

void *__real_malloc(size_t);
void __real_free(void *);

/* Freed memory is kept for a while, so that a use of it is caught; the oldest goes back first. */
static int give_back_oldest(void) {
  struct block *b = oldest;
  if (!b) return 0;
  oldest = b->next;
  if (!oldest) newest = 0;
  kept -= b->size;
  uptr raw = b->raw;
  mark(raw, b->total, NOTHING);
  __real_free((void *)raw);
  return 1;
}
static void *take(uptr align, uptr size) {
  init();
  if (size > MEMORY_END || align > MEMORY_END) return 0;
  if (align < 16) align = 16;
  uptr after = size <= 64 ? 32 : size <= 512 ? 64 : 256;
  uptr total = BEFORE + align + size + after + 8, raw;
  while (!(raw = (uptr)__real_malloc(total))) if (!give_back_oldest()) return 0;
  uptr at = (raw + BEFORE + align - 1) & ~(align - 1);
  struct block *b = (struct block *)(at - BEFORE);
  *b = (struct block){.size = size, .raw = raw, .total = total & ~7u, .next = live, .state = LIVE, .number = library ? ALL : taken++, .library = library};
  if (live) live->prev = b;
  live = b;
  mark(at - BEFORE, BEFORE + size + after, HEAP);
  allow(at, size);
  memset((void *)at, UNSET, size); /* 0 would look like a value the program had set */
  if (b->number < ${TRACED_BLOCKS}) clg_taken(b->number);
  return (void *)at;
}
/* Registered before main, so it runs after everything the program itself left for its end. */
__attribute__((destructor)) static void count_live(void) {
  uptr blocks = 0, bytes = 0, first = 0;
  for (struct block *b = live; b; b = b->next) {
    if (b->library) continue; /* a file left open is told of by its name (disk.ts) */
    blocks++;
    bytes += b->size;
    first = b->number; /* newest first */
  }
  if (blocks) clg_leak(blocks, bytes, first);
}
static struct block *owned(void *p) {
  uptr at = (uptr)p;
  if (at >= STACK_LOW && at < MEMORY_END && (at & 15) == 0) {
    struct block *b = (struct block *)(at - BEFORE);
    u8 before = SHADOW(at - 1);
    if (before == HEAP && b->state == LIVE) return b;
    if (before == FREED && b->state == DEAD) report(FREE_TWICE, at, at, 0);
  }
  report(FREE_OTHER, at, at, 0);
}
void *__wrap_malloc(size_t n) { return take(16, n); }
void *__wrap_aligned_alloc(size_t align, size_t n) { return align & (align - 1) ? 0 : take(align, n); }
void *__wrap_calloc(size_t count, size_t size) {
  if (size && count > ALL / size) return 0;
  void *p = take(16, count * size);
  return p ? memset(p, 0, count * size) : 0;
}
static void drop(struct block *b) {
  if (b->prev) b->prev->next = b->next; else live = b->next;
  if (b->next) b->next->prev = b->prev;
  b->state = DEAD;
  b->next = 0;
  mark((uptr)b, BEFORE + b->size, FREED);
  if (newest) newest->next = b; else oldest = b;
  newest = b;
  kept += b->size;
  while (kept > KEEP && oldest != newest) give_back_oldest();
}
void __wrap_free(void *p) { if (p) drop(owned(p)); }
void *__wrap_realloc(void *p, size_t n) {
  if (!p) return take(16, n);
  struct block *b = owned(p);
  void *q = take(16, n);
  if (!q) return 0;
  memcpy(q, p, n < b->size ? n : b->size);
  drop(b);
  return q;
}

/* ---- text ---- */

size_t __wrap_strlen(const char *s) { return text(s, ALL); }
size_t __wrap_strnlen(const char *s, size_t n) { return text(s, n); }
char *__wrap_strcpy(char *to, const char *s) {
  uptr n = text(s, ALL) + 1;
  check(WRITE, to, n);
  return memmove(to, s, n);
}
STAND_IN(char *, strncpy, char *to, const char *s, size_t n) {
  text(s, n);
  check(WRITE, to, n);
  return __real_strncpy(to, s, n);
}
static char *append(char *to, const char *s, uptr max) {
  uptr at = text(to, ALL), n = text(s, max);
  check(WRITE, to, at + n + 1);
  memmove(to + at, s, n);
  to[at + n] = 0;
  return to;
}
char *__wrap_strcat(char *to, const char *s) { return append(to, s, ALL); }
char *__wrap_strncat(char *to, const char *s, size_t n) { return append(to, s, n); }
static int compare(const char *a, const char *b, uptr max) {
  for (uptr i = 0; i < max; i++) {
    if (bad((uptr)a + i)) report(TEXT, (uptr)a + i, (uptr)a, i + 1);
    if (bad((uptr)b + i)) report(TEXT, (uptr)b + i, (uptr)b, i + 1);
    if (a[i] != b[i] || !a[i]) return (u8)a[i] - (u8)b[i];
  }
  return 0;
}
int __wrap_strcmp(const char *a, const char *b) { return compare(a, b, ALL); }
int __wrap_strncmp(const char *a, const char *b, size_t n) { return compare(a, b, n); }
STAND_IN(int, memcmp, const void *a, const void *b, size_t n) {
  check(READ, a, n);
  check(READ, b, n);
  return __real_memcmp(a, b, n);
}
void *__wrap_memchr(const void *from, int c, size_t n) { /* reads no further than the match */
  const u8 *p = from;
  for (uptr i = 0; i < n; i++) {
    check(READ, p + i, 1);
    if (p[i] == (u8)c) return (void *)(p + i);
  }
  return 0;
}
STAND_IN(char *, strchr, const char *s, int c) { text(s, ALL); return __real_strchr(s, c); }
STAND_IN(char *, strrchr, const char *s, int c) { text(s, ALL); return __real_strrchr(s, c); }
STAND_IN(char *, strstr, const char *s, const char *t) { text(s, ALL); text(t, ALL); return __real_strstr(s, t); }
STAND_IN(char *, strpbrk, const char *s, const char *t) { text(s, ALL); text(t, ALL); return __real_strpbrk(s, t); }
STAND_IN(size_t, strspn, const char *s, const char *t) { text(s, ALL); text(t, ALL); return __real_strspn(s, t); }
STAND_IN(size_t, strcspn, const char *s, const char *t) { text(s, ALL); text(t, ALL); return __real_strcspn(s, t); }
STAND_IN(char *, strtok, char *s, const char *t) { if (s) text(s, ALL); text(t, ALL); return __real_strtok(s, t); }
STAND_IN(int, atoi, const char *s) { text(s, ALL); return __real_atoi(s); }
STAND_IN(long, atol, const char *s) { text(s, ALL); return __real_atol(s); }
STAND_IN(long long, atoll, const char *s) { text(s, ALL); return __real_atoll(s); }
STAND_IN(double, atof, const char *s) { text(s, ALL); return __real_atof(s); }
STAND_IN(long, strtol, const char *s, char **end, int base) { text(s, ALL); return __real_strtol(s, end, base); }
STAND_IN(unsigned long, strtoul, const char *s, char **end, int base) { text(s, ALL); return __real_strtoul(s, end, base); }
STAND_IN(long long, strtoll, const char *s, char **end, int base) { text(s, ALL); return __real_strtoll(s, end, base); }
STAND_IN(unsigned long long, strtoull, const char *s, char **end, int base) { text(s, ALL); return __real_strtoull(s, end, base); }
STAND_IN(double, strtod, const char *s, char **end) { text(s, ALL); return __real_strtod(s, end); }

/* ---- files ---- */

/* A file that did not open is NULL, and one that was closed is freed memory. */
static void file(const FILE *f) { if (bad((uptr)f)) report(NOT_FILE, (uptr)f, (uptr)f, 0); }

#define LIBRARY(type, call) library++; type result = call; library--; return result
STAND_IN(FILE *, fopen, const char *name, const char *mode) { text(name, ALL); text(mode, ALL); LIBRARY(FILE *, __real_fopen(name, mode)); }
STAND_IN(int, remove, const char *name) { text(name, ALL); LIBRARY(int, __real_remove(name)); }
STAND_IN(int, rename, const char *from, const char *to) { text(from, ALL); text(to, ALL); LIBRARY(int, __real_rename(from, to)); }
STAND_IN(int, fclose, FILE *f) { file(f); return __real_fclose(f); }
STAND_IN(int, fflush, FILE *f) { if (f) file(f); return __real_fflush(f); }
STAND_IN(int, feof, FILE *f) { file(f); return __real_feof(f); }
STAND_IN(int, ferror, FILE *f) { file(f); return __real_ferror(f); }
STAND_IN(void, clearerr, FILE *f) { file(f); __real_clearerr(f); }
STAND_IN(int, fseek, FILE *f, long offset, int whence) { file(f); return __real_fseek(f, offset, whence); }
STAND_IN(long, ftell, FILE *f) { file(f); return __real_ftell(f); }
STAND_IN(void, rewind, FILE *f) { file(f); __real_rewind(f); }
STAND_IN(int, fputs, const char *s, FILE *f) { file(f); return __real_fputs(s, f); }
STAND_IN(int, fputc, int c, FILE *f) { file(f); return __real_fputc(c, f); }
STAND_IN(int, putc, int c, FILE *f) { file(f); return __real_putc(c, f); }
STAND_IN(int, fgetc, FILE *f) { file(f); return __real_fgetc(f); }
STAND_IN(int, getc, FILE *f) { file(f); return __real_getc(f); }
STAND_IN(int, ungetc, int c, FILE *f) { file(f); return __real_ungetc(c, f); }
STAND_IN(int, vfprintf, FILE *f, const char *format, va_list args) { file(f); return __real_vfprintf(f, format, args); }

static uptr product(uptr size, uptr count) { return size && count > ALL / size ? ALL : size * count; }
/* The size must fit even when the file is shorter: how much it holds is nothing to count on. */
STAND_IN(size_t, fread, void *to, size_t size, size_t count, FILE *f) {
  file(f);
  uptr n = product(size, count), room = 0;
  while (room < n && !bad((uptr)to + room)) room++;
  if (room == 0) check(WRITE, to, n);
  else if (room < n) report(SIZE, (uptr)to + room, (uptr)to, n);
  return __real_fread(to, size, count, f);
}
STAND_IN(size_t, fwrite, const void *from, size_t size, size_t count, FILE *f) {
  file(f);
  check(READ, from, product(size, count));
  return __real_fwrite(from, size, count, f);
}

/* ---- text read and printed into memory ---- */

/* Lets fgets write one byte too many at most, and only then says so: a short line does fit. */
STAND_IN(char *, fgets, char *to, int n, FILE *f) {
  file(f);
  int room = 0;
  while (room < n && !bad((uptr)to + room)) room++;
  if (room == 0 && n > 0) check(WRITE, to, n);
  char *line = __real_fgets(to, room < n ? room + 1 : n, f);
  if (line && room < n && length(line) >= (uptr)room) report(SIZE, (uptr)to + room, (uptr)to, n);
  return line;
}

STAND_IN(int, vsnprintf, char *to, size_t n, const char *format, va_list args) {
  va_list again;
  va_copy(again, args);
  int size = __real_vsnprintf(0, 0, format, again);
  va_end(again);
  if (n && size >= 0) check(WRITE, to, (uptr)size + 1 < n ? (uptr)size + 1 : n);
  return __real_vsnprintf(to, n, format, args);
}

/* Walks a scanf format beside its arguments. Before reading (done < 0) every place must hold its value; after it,
   each text among the first "done" values must fit, its NUL included. */
static void places(const char *f, va_list args, int done) {
  int seen = 0;
  while (*f) {
    if (*f++ != '%') continue;
    if (*f == '%') { f++; continue; }
    int skip = *f == '*';
    if (skip) f++;
    uptr width = 0, size = sizeof(int);
    while (*f >= '0' && *f <= '9') width = width * 10 + (*f++ - '0');
    int l = 0;
    for (;; f++) {
      if (*f == 'h') size = size == 2 ? 1 : 2;
      else if (*f == 'l') l++;
      else if (*f == 'j') l = 2;
      else if (*f == 'L') l = 3;
      else if (*f != 'z' && *f != 't') break;
    }
    char c = *f;
    if (!c) return;
    f++;
    if (c == '[') {
      if (*f == '^') f++;
      if (*f == ']') f++;
      while (*f && *f != ']') f++;
      if (*f) f++;
    }
    if (skip) continue;
    char *to = va_arg(args, char *);
    int is_text = c == 's' || c == '[';
    int is_real = c == 'a' || c == 'e' || c == 'f' || c == 'g' || c == 'A' || c == 'E' || c == 'F' || c == 'G';
    if (done < 0) {
      if (is_text) size = 1;
      else if (c == 'c') size = width ? width : 1;
      else if (l >= 2) size = l == 3 && is_real ? sizeof(long double) : 8;
      else if (l == 1 && is_real) size = sizeof(double);
      check(WRITE, to, size);
    } else if (c != 'n') {
      if (seen++ >= done) return;
      if (is_text && l == 0) check(WORD, to, length(to) + 1);
    }
  }
}
STAND_IN(int, vfscanf, FILE *f, const char *format, va_list args) {
  file(f);
  va_list again;
  va_copy(again, args);
  places(format, again, -1);
  va_end(again);
  va_copy(again, args);
  int done = __real_vfscanf(f, format, args);
  if (done > 0) places(format, again, done);
  va_end(again);
  return done;
}
`;
