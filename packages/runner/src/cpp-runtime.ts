// The part of a C++ program that the compiler's own library leaves out, compiled once and linked into every C++
// program (compile.ts).
//
// Exceptions: the libc++ that comes with @yowasp/clang is built without them, and there is no unwinder. With
// -fwasm-exceptions the engine itself walks the stack; what is left to do is to keep the thrown object, to say which
// handler of a function takes it (clang asks in _Unwind_CallPersonality, with the function's table of handlers, the
// LSDA of the Itanium ABI), and to destroy it after the last handler. For a single thread, and without
// std::exception_ptr.
//
// Words: what stops the program tells the executor why, through two imports. clg_library carries a text: libc++'s own
// ("...: vector[] index out of bounds"), or one of STOP. clg_thrown comes before each of the first throws, so that the
// line is known if nobody catches it; the exported clg_uncaught then says what it was.

/** The imports the runtime reports through, and the export that describes an exception nobody caught. */
export const LIBRARY_IMPORT = 'clg_library';
export const THROWN_IMPORT = 'clg_thrown';
export const UNCAUGHT_EXPORT = 'clg_uncaught';
/** Only so many throws are told of: each costs a stack trace. */
export const TRACED_THROWS = 500;
/** What clg_library carries when it is not libc++ that stopped the program. */
export const STOP = { leaving: '!leaving', nothingToRethrow: '!rethrow', terminate: '!terminate' } as const;

/** Linked in place of std::terminate (wasm-ld's --wrap). */
export const TERMINATE = '_ZSt9terminatev';

export const CPP_RUNTIME = String.raw`
#include <cstdarg>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <new>
#include <stdexcept>
#include <typeinfo>
#include <unwind.h>

#define FROM_EXECUTOR(name) __attribute__((import_module("env"), import_name(#name)))
extern "C" [[noreturn]] void clg_library(const char *text) FROM_EXECUTOR(${LIBRARY_IMPORT});
extern "C" void clg_thrown(unsigned number) FROM_EXECUTOR(${THROWN_IMPORT});

// clang's throw and catch carry the exception under this tag.
__asm__(".globl __cpp_exception\n.tagtype __cpp_exception i32\n__cpp_exception:\n");

namespace {

// The type_info classes of libc++abi answer "does a handler for this type take that one?" in their third virtual function.
struct Catchable : std::type_info {
  virtual void unused1() const;
  virtual void unused2() const;
  virtual bool can_catch(const Catchable *thrown, void *&object) const = 0;
};

// Stands before every thrown object. On wasm a destructor returns its object.
struct Thrown {
  const std::type_info *type;
  void *(*destroy)(void *);
  Thrown *below;    // the one being handled around this
  int handlers;     // how many handlers hold it; negative while it is thrown again
  unsigned number;  // which throw it was, from 0
  void *adjusted;   // the object as its handler sees it
  alignas(16) _Unwind_Exception unwind;
};

Thrown *handled = nullptr;  // the innermost exception that a handler holds
Thrown *latest = nullptr;   // the one thrown last
int flying = 0;             // thrown and not yet with a handler
unsigned throws = 0;

void *object_of(Thrown *t) { return t + 1; }
Thrown *thrown_of(void *object) { return static_cast<Thrown *>(object) - 1; }
Thrown *thrown_by(void *unwind) { return reinterpret_cast<Thrown *>(static_cast<char *>(unwind) - offsetof(Thrown, unwind)); }

bool takes(const std::type_info &handler, const Thrown *t, void *&object) {
  return static_cast<const Catchable &>(handler).can_catch(static_cast<const Catchable *>(t->type), object);
}

std::uintptr_t read_unsigned(const std::uint8_t *&p) {
  std::uintptr_t value = 0;
  unsigned shift = 0;
  std::uint8_t byte;
  do {
    byte = *p++;
    value |= static_cast<std::uintptr_t>(byte & 0x7f) << shift;
    shift += 7;
  } while (byte & 0x80);
  return value;
}

std::intptr_t read_signed(const std::uint8_t *&p) {
  std::uintptr_t value = 0;
  unsigned shift = 0;
  std::uint8_t byte;
  do {
    byte = *p++;
    value |= static_cast<std::uintptr_t>(byte & 0x7f) << shift;
    shift += 7;
  } while (byte & 0x80);
  if ((byte & 0x40) && shift < 8 * sizeof value) value |= ~static_cast<std::uintptr_t>(0) << shift;
  return static_cast<std::intptr_t>(value);
}

}  // namespace

extern "C" {

// Filled by the code around a call that may throw, before it asks _Unwind_CallPersonality.
struct LandingPad {
  std::uintptr_t index;
  const std::uint8_t *lsda;
  std::uintptr_t selector;
};
LandingPad __wasm_lpad_context;

// Writes which of the function's handlers takes the exception: 0 when only clean-up is left to do there.
_Unwind_Reason_Code _Unwind_CallPersonality(void *unwind) {
  Thrown *t = thrown_by(unwind);
  LandingPad &pad = __wasm_lpad_context;
  pad.selector = 0;
  const std::uint8_t *p = pad.lsda;
  if (p == nullptr) return _URC_CONTINUE_UNWIND;
  constexpr std::uint8_t omitted = 0xff;
  if (*p++ != omitted) read_unsigned(p);
  const std::uint8_t *types = nullptr;
  if (*p++ != omitted) {
    const std::uintptr_t offset = read_unsigned(p);
    types = p + offset;
  }
  p++;  // how the call sites are written: always as read_unsigned reads them
  const std::uintptr_t length = read_unsigned(p);
  const std::uint8_t *actions = p + length;
  std::uintptr_t first = 0;
  for (std::uintptr_t i = 0; i <= pad.index && p < actions; i++) {
    read_unsigned(p);
    first = read_unsigned(p);
  }
  if (first == 0) return _URC_CONTINUE_UNWIND;
  for (const std::uint8_t *action = actions + first - 1;;) {
    const std::intptr_t type_index = read_signed(action);
    const std::uint8_t *from = action;
    const std::intptr_t next = read_signed(action);
    if (type_index > 0) {
      const std::type_info *handler = reinterpret_cast<const std::type_info *const *>(types)[-type_index];
      void *object = object_of(t);
      if (handler == nullptr || takes(*handler, t, object)) {  // nullptr is catch (...)
        t->adjusted = object;
        pad.selector = static_cast<std::uintptr_t>(type_index);
        return _URC_HANDLER_FOUND;
      }
    }
    if (next == 0) return _URC_CONTINUE_UNWIND;
    action = from + next;
  }
}

// Named in every table, called by none: clang's code asks _Unwind_CallPersonality.
_Unwind_Reason_Code __gxx_personality_wasm0(...) { return _URC_CONTINUE_UNWIND; }

void *__cxa_allocate_exception(std::size_t size) noexcept {
  void *room = std::calloc(1, sizeof(Thrown) + size);
  if (room == nullptr) clg_library("${STOP.terminate}");
  return object_of(static_cast<Thrown *>(room));
}

void __cxa_free_exception(void *object) noexcept { std::free(thrown_of(object)); }

[[noreturn]] void __cxa_throw(void *object, std::type_info *type, void *(*destroy)(void *)) {
  Thrown *t = thrown_of(object);
  t->type = type;
  t->destroy = destroy;
  t->adjusted = object;
  t->number = throws++;
  if (t->number < ${TRACED_THROWS}) clg_thrown(t->number);
  latest = t;
  flying++;
  __builtin_wasm_throw(0, &t->unwind);
}

void *__cxa_get_exception_ptr(void *unwind) noexcept { return thrown_by(unwind)->adjusted; }

void *__cxa_begin_catch(void *unwind) noexcept {
  Thrown *t = thrown_by(unwind);
  t->handlers = (t->handlers < 0 ? -t->handlers : t->handlers) + 1;
  if (t != handled) {
    t->below = handled;
    handled = t;
  }
  flying--;
  return t->adjusted;
}

void __cxa_end_catch() {
  Thrown *t = handled;
  if (t == nullptr) return;
  if (t->handlers < 0) {  // on its way out again: the next handler destroys it
    if (++t->handlers == 0) handled = t->below;
  } else if (--t->handlers == 0) {
    handled = t->below;
    if (t->destroy != nullptr) t->destroy(object_of(t));
    std::free(t);
  }
}

[[noreturn]] void __cxa_rethrow() {
  Thrown *t = handled;
  if (t == nullptr) clg_library("${STOP.nothingToRethrow}");
  t->handlers = -t->handlers;
  latest = t;
  flying++;
  __builtin_wasm_throw(0, &t->unwind);
}

// An exception at the edge of a noexcept function ends here.
[[noreturn]] void __wrap_${TERMINATE}() {
  clg_library(flying > 0 || handled != nullptr ? "${STOP.leaving}" : "${STOP.terminate}");
}

// For the executor, once an exception has left main: the number of its throw, its type's name, and its text.
__attribute__((used)) const char *${UNCAUGHT_EXPORT}() {
  static char text[1024];
  if (latest == nullptr) return "";
  void *object = object_of(latest);
  const char *what = "";
  if (takes(typeid(std::exception), latest, object)) what = static_cast<const std::exception *>(object)->what();
  std::snprintf(text, sizeof text, "%u\n%.400s\n%.500s", latest->number, latest->type->name(), what);
  return text;
}

// The memory checks ask for this from containers; what a container keeps in reserve is left to libc++'s own checks.
void __sanitizer_annotate_contiguous_container(const void *, const void *, const void *, const void *) {}

// std::__libcpp_verbose_abort, which libc++ calls when a program breaks one of its rules. Its compiled part, built
// without exceptions, also comes here where it would have thrown, with a text such as
//   invalid_argument was thrown in -fno-exceptions mode with message "stoi: no conversion"
// and that becomes the exception after all. (Under its linker name, because libc++ declares it noexcept.) The text is
// often a std::string of a function there, which has no code to destroy it on an exception's way out: free its room.
extern unsigned char __heap_base;
[[noreturn]] void clg_verbose_abort(const char *format, ...) __asm__("_ZNSt3__222__libcpp_verbose_abortEPKcz");
void clg_verbose_abort(const char *format, ...) {
  static char text[1024];
  va_list args;
  va_start(args, format);
  std::vsnprintf(text, sizeof text, format, args);
  va_end(args);
  va_start(args, format);
  char *given = std::strstr(format, "%s") == nullptr ? nullptr : va_arg(args, char *);
  va_end(args);
  if (std::strstr(text, " was thrown in -fno-exceptions mode") != nullptr) {
    if (given >= reinterpret_cast<char *>(&__heap_base)) std::free(given);
    char *what = std::strchr(text, '"');
    if (what != nullptr) {
      what++;
      if (char *end = std::strrchr(what, '"')) *end = '\0';
    }
    const auto is = [](const char *name) { return std::strncmp(text, name, std::strlen(name)) == 0; };
    if (is("invalid_argument ")) throw std::invalid_argument(what == nullptr ? "" : what);
    if (is("out_of_range ")) throw std::out_of_range(what == nullptr ? "" : what);
    if (is("length_error ")) throw std::length_error(what == nullptr ? "" : what);
    if (is("bad_alloc ")) throw std::bad_alloc();
  }
  clg_library(text);
}

}  // extern "C"
`;
