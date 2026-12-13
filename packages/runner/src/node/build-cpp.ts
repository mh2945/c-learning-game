// `npm run build:cpp`: makes what C++ programs need compiled ahead. Takes some 20 seconds once, nothing after that.
import { buildCppParts, cppPartsFolder } from './cpp-parts.ts';

const started = performance.now();
const made = await buildCppParts();
const seconds = ((performance.now() - started) / 1000).toFixed(1);
console.log(made ? `C++ 준비 파일을 만들었습니다: ${cppPartsFolder} (${seconds}초)` : 'C++ 준비 파일이 이미 있습니다.');
