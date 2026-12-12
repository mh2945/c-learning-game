import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// The checks clang compiles in must stop on the mistakes that otherwise pass in silence: the program prints
// the right answer and only the memory next to it is wrong. A learner's run (O0) also says where and why.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const HEAD = '#include <limits.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n';
const run = async (code: string, optLevel: 'O0' | 'trap') => {
  const resp = await runner.run({ code: HEAD + code, optLevel });
  if (!resp.compile.ok) throw new Error(JSON.stringify(resp.compile.diagnostics));
  return resp.results[0]!;
};
const main = (decl: string, rest: string) => `int main(void){ ${decl}\n${rest} }`; // `rest` is on line 6

describe("a learner's run", () => {
  it.each([
    [
      'a write past an array',
      main('int a[5]={0}; int i=5;', 'a[i]=3; printf("%d\\n",a[0]);'),
      '배열 범위 초과: 6번째 줄에서 칸이 5개인 배열의 범위를 벗어났습니다. 인덱스가 5인데, 쓸 수 있는 인덱스는 0부터 4까지입니다.',
    ],
    [
      'a negative index',
      main('int a[5]={0}; int i=-1;', 'printf("%d\\n",a[i]);'),
      '배열 범위 초과: 6번째 줄에서 칸이 5개인 배열의 범위를 벗어났습니다. 인덱스가 -1인데, 쓸 수 있는 인덱스는 0부터 4까지입니다.',
    ],
    [
      'an index of 64 bits',
      main('int a[5]={0}; long long i=7;', 'printf("%d\\n",a[i]);'),
      '배열 범위 초과: 6번째 줄에서 칸이 5개인 배열의 범위를 벗어났습니다. 인덱스가 7인데, 쓸 수 있는 인덱스는 0부터 4까지입니다.',
    ],
    [
      'an unsigned index below zero',
      main('int a[5]={0}; unsigned i=0;', 'i--; printf("%d\\n",a[i]);'),
      '배열 범위 초과: 6번째 줄에서 칸이 5개인 배열의 범위를 벗어났습니다. 인덱스가 4294967295인데, 쓸 수 있는 인덱스는 0부터 4까지입니다.',
    ],
    [
      'a column past its row',
      main('int g[3][4]={{0}}; int c=4;', 'g[0][c]=1; printf("%d\\n",g[1][0]);'),
      '배열 범위 초과: 6번째 줄에서 칸이 4개인 배열의 범위를 벗어났습니다. 인덱스가 4인데, 쓸 수 있는 인덱스는 0부터 3까지입니다.',
    ],
    [
      'a row past the last',
      main('int g[3][4]={{0}}; int r=3;', 'g[r][0]=1; printf("%d\\n",g[1][0]);'),
      '배열 범위 초과: 6번째 줄에서 칸이 3개인 배열의 범위를 벗어났습니다. 인덱스가 3인데, 쓸 수 있는 인덱스는 0부터 2까지입니다.',
    ],
    [
      'an array whose size is a variable',
      main('int n=4; int a[n]; int i=4; a[0]=1;', 'a[i]=1; printf("%d\\n",a[0]);'),
      '배열 범위 초과: 6번째 줄에서 배열의 범위를 벗어났습니다. 인덱스가 4입니다.',
    ],
    [
      'an array of a negative size',
      main('int n=-4;', 'int a[n]; a[0]=1; printf("%d\\n",a[0]);'),
      '배열 크기 오류: 6번째 줄에서 배열의 칸 수가 -4입니다. 칸 수는 1 이상이어야 합니다.',
    ],
    [
      'a NULL read',
      main('int *p=NULL;', 'printf("%d\\n",*p);'),
      'NULL 포인터 접근: 6번째 줄에서 NULL 포인터로 값을 읽으려 했습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    ],
    [
      'a NULL write',
      main('int *p=NULL;', '*p=3; puts("x");'),
      'NULL 포인터 접근: 6번째 줄에서 NULL 포인터로 값을 쓰려 했습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    ],
    [
      'an index on a NULL pointer',
      main('int *p=NULL;', 'p[3]=3; puts("x");'),
      'NULL 포인터 접근: 6번째 줄에서 NULL 포인터로 다른 칸의 주소를 계산하려 했습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    ],
    [
      'a member of a NULL struct pointer',
      'struct S{int a,b;};' + main('struct S *p=NULL;', 'p->b=3; puts("x");'),
      'NULL 포인터 접근: 6번째 줄에서 NULL 포인터로 멤버에 접근하려 했습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    ],
    [
      'NULL given to a library function',
      main('char *p=NULL; int n=3;', 'memset(p,0,n); puts("x");'),
      'NULL 포인터 접근: 6번째 줄에서 NULL을 받지 않는 함수에 NULL 포인터를 넘겼습니다. 포인터가 NULL인지 먼저 확인하십시오.',
    ],
    [
      'a pointer that cannot hold the type',
      main('char c[8]={0}; int *p=(int*)(void*)(c+1);', 'printf("%d\\n",*p);'),
      '잘못된 포인터: 6번째 줄에서 포인터가 int 값이 놓일 수 없는 주소를 가리킵니다.',
    ],
    ['a signed overflow', main('int a=INT_MAX;', 'a=a+1; printf("%d\\n",a);'), '정수 오버플로: 6번째 줄에서 덧셈 결과가 int의 범위를 넘었습니다.'],
    ['an overflow of ++', main('int a=INT_MAX;', 'a++; printf("%d\\n",a);'), '정수 오버플로: 6번째 줄에서 덧셈 결과가 int의 범위를 넘었습니다.'],
    ['an overflow of --', main('int a=INT_MIN;', 'a--; printf("%d\\n",a);'), '정수 오버플로: 6번째 줄에서 뺄셈 결과가 int의 범위를 넘었습니다.'],
    [
      'an overflow of long long',
      main('long long a=LLONG_MAX;', 'a*=2; printf("%lld\\n",a);'),
      '정수 오버플로: 6번째 줄에서 곱셈 결과가 long long의 범위를 넘었습니다.',
    ],
    ['a negation with no result', main('int a=INT_MIN;', 'a=-a; printf("%d\\n",a);'), '정수 오버플로: 6번째 줄에서 부호를 바꾼 결과가 int의 범위를 넘었습니다.'],
    ['a division with no result', main('int a=INT_MIN,b=-1;', 'printf("%d\\n",a/b);'), '정수 오버플로: 6번째 줄에서 나눗셈 결과가 int의 범위를 넘었습니다.'],
    ['a division by zero', main('int a=3,b=0;', 'printf("%d\\n",a/b);'), '0으로 나눔: 6번째 줄에서 나누는 값이 0입니다. 나누기 전에 0인지 확인하십시오.'],
    ['a remainder by zero', main('long long a=3,b=0;', 'printf("%lld\\n",a%b);'), '0으로 나눔: 6번째 줄에서 나누는 값이 0입니다. 나누기 전에 0인지 확인하십시오.'],
    [
      'a shift by the width',
      main('unsigned m=1u; int c=32;', 'printf("%u\\n",m<<c);'),
      '잘못된 시프트: 6번째 줄에서 시프트 수가 32입니다. unsigned int 값은 0부터 31까지만 시프트할 수 있습니다.',
    ],
    [
      'a negative shift',
      main('unsigned m=1u; int c=-2;', 'printf("%u\\n",m>>c);'),
      '잘못된 시프트: 6번째 줄에서 시프트 수가 -2입니다. unsigned int 값은 0부터 31까지만 시프트할 수 있습니다.',
    ],
    ['a shift of a negative value', main('int m=-1;', 'printf("%d\\n",m<<1);'), '잘못된 시프트: 6번째 줄에서 음수를 왼쪽으로 시프트했습니다.'],
    ['a shift out of int', main('int m=3;', 'printf("%d\\n",m<<31);'), '잘못된 시프트: 6번째 줄에서 시프트 결과가 int의 범위를 넘었습니다.'],
    ['a double too big for int', main('double d=1e20;', 'printf("%d\\n",(int)d);'), '변환 오류: 6번째 줄에서 실수 값이 int의 범위를 넘었습니다.'],
    [
      'a _Bool that was never set',
      main('_Bool b; memset(&b,5,1);', 'printf("%d\\n",b);'),
      '잘못된 값: 6번째 줄에서 읽은 변수에 _Bool이 가질 수 없는 값이 들어 있습니다. 값을 넣지 않은 변수인지 확인하십시오.',
    ],
  ])('explains %s', async (_name, code, reason) => {
    expect(await run(code, 'O0')).toMatchObject({ outcome: 'crash', exitCode: null, crashReason: reason });
  });

  it('keeps what was printed before the stop, even without a line end', async () => {
    const code = main('int a[3]={1,2,3};', 'for(int i=0;i<=3;i++) printf("%d ",a[i]);');
    expect(await run(code, 'O0')).toMatchObject({ outcome: 'crash', stdout: '1 2 3 ' });
  });

  it('lets nothing else be imported', async () => {
    const code = `__attribute__((import_module("env"), import_name("toString"))) int f(void);\n${main('', 'return f();')}`;
    const r = await run(code, 'O0');
    expect(r.crashReason).toBe('알 수 없는 실행 오류: 지원하지 않는 import env.toString');
  });
});

describe('the trap level', () => {
  it.each([
    ['a write past an array', 'int main(void){int a[5]; for(int i=0;i<=5;i++) a[i]=i; printf("%d\\n",a[2]);}'],
    ['a read past an array', 'int main(void){int a[3]={1,2,3}; int s=0; for(int i=0;i<=3;i++) s+=a[i]; printf("%d\\n",s>0);}'],
    ['a row overrun in a 2D array', 'int main(void){int g[3][4]={{0}}; for(int c=0;c<=4;c++) g[0][c]=c; printf("%d\\n",g[0][1]);}'],
    ['a NULL read', 'int main(void){int *p=NULL; printf("%d\\n",*p);}'],
    ['a signed overflow', 'int main(void){int a=INT_MAX; a=a+1; printf("%d\\n",a<0);}'],
    ['a shift by the width', 'int main(void){unsigned m=1u; int c=32; printf("%u\\n",m<<c);}'],
  ])('stops on %s, like a learner\'s run', async (_name, code) => {
    expect((await run(code, 'O0')).outcome).toBe('crash');
    expect((await run(code, 'trap')).outcome).toBe('crash');
  });

  it.each([
    ['an array passed to a function', 'void fill(int *p,int n){for(int i=0;i<=n;i++) p[i]=i;} int main(void){int a[5]; fill(a,5); printf("%d\\n",a[2]);}'],
    ['a pointer walking past the end', 'int main(void){int a[4]={1,2,3,4}; int s=0; for(int *p=a;p<=a+4;p++) s+=*p; printf("%d\\n",s>0);}'],
    ['a write past malloc', 'int main(void){int *a=malloc(5*sizeof *a); if(!a) return 1; for(int i=0;i<=5;i++) a[i]=i; printf("%d\\n",a[2]); free(a);}'],
  ])('stops on %s, which a learner\'s run lets pass', async (_name, code) => {
    expect((await run(code, 'O0')).outcome).toBe('ok');
    const r = await run(code, 'trap');
    expect(r.outcome).toBe('crash');
    expect(r.crashReason).toMatch(/^메모리 접근 위반: .*배열이나 할당받은 공간의 범위를 벗어났습니다\.$/);
  });

  it('shows a variable that was never set', async () => {
    const code = 'int main(void){int a[2]; a[0]=1; int s=0; for(int i=0;i<2;i++) s+=a[i]; printf("%d\\n",s);}';
    expect((await run(code, 'trap')).stdout).not.toBe((await run(code, 'O0')).stdout);
  });
});

describe('right programs', () => {
  it.each([
    ['an array used to its last cell', 'int main(void){int a[5]; for(int i=0;i<5;i++) a[i]=i*i; printf("%d\\n",a[4]);}', '16\n'],
    ['a pointer that stops one past the end', 'int main(void){int a[4]={1,2,3,4}; int s=0; for(int *p=a;p<&a[4];p++) s+=*p; printf("%d\\n",s);}', '10\n'],
    ['an unsigned wrap', 'int main(void){unsigned a=0; a--; printf("%u\\n",a);}', '4294967295\n'],
    ['a division of doubles by zero', 'int main(void){double a=1,b=0; printf("%f\\n",a/b);}', 'inf\n'],
    ['a NULL given to free', 'int main(void){int *p=NULL; free(p); puts("ok");}', 'ok\n'],
    [
      'a list on the heap',
      'struct N{int v;struct N*n;}; int main(void){struct N*h=NULL; for(int i=0;i<3;i++){struct N*x=malloc(sizeof *x); if(!x) return 1; x->v=i;x->n=h;h=x;} for(struct N*p=h;p;p=p->n) printf("%d",p->v); while(h){struct N*n=h->n; free(h); h=n;} printf("\\n");}',
      '210\n',
    ],
  ])('run %s at both levels', async (_name, code, stdout) => {
    expect(await run(code, 'O0')).toMatchObject({ outcome: 'ok', stdout });
    expect(await run(code, 'trap')).toMatchObject({ outcome: 'ok', stdout });
  });
});
