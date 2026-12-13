// How an import ends the program.
//
// It can only throw, and the clean-up code of C++ catches whatever comes from outside: the destructors of the objects
// still alive would run, print, and stop the program once more for a reason of their own. Nothing in a program catches
// a trap. So what an import throws is kept here, and the program ends in a trap instead.

// (module (func (export "t") unreachable))
const TRAP = new Uint8Array([
  ...[0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00],
  ...[0x01, 0x04, 0x01, 0x60, 0x00, 0x00],
  ...[0x03, 0x02, 0x01, 0x00],
  ...[0x07, 0x05, 0x01, 0x01, 0x74, 0x00, 0x00],
  ...[0x0a, 0x05, 0x01, 0x03, 0x00, 0x00, 0x0b],
]);

let made: (() => void) | undefined;
const trap = (): void => {
  made ??= new WebAssembly.Instance(new WebAssembly.Module(TRAP)).exports.t as () => void;
  made();
};

export interface StopWatch {
  /** `fn` as an import of the program: what it throws ends the program. */
  ending(fn: (...args: unknown[]) => unknown): (...args: unknown[]) => unknown;
  /** What an import threw first; undefined when none did. */
  first(): unknown;
}

export function watchStops(): StopWatch {
  let first: unknown;
  return {
    ending:
      (fn) =>
      (...args) => {
        try {
          return fn(...args);
        } catch (err) {
          first ??= err;
          trap();
          throw err; // not reached: the trap has thrown
        }
      },
    first: () => first,
  };
}
