import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// The trap level must stop on the mistakes that otherwise pass in silence: the program prints the right
// answer at O0 and O2 and only the memory next to it is wrong.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const HEAD = '#include <limits.h>\n#include <stdio.h>\n#include <stdlib.h>\n';
const run = async (code: string, optLevel: 'O0' | 'trap') => {
  const resp = await runner.run({ code: HEAD + code, optLevel });
  if (!resp.compile.ok) throw new Error(JSON.stringify(resp.compile.diagnostics));
  return resp.results[0]!;
};

describe('the trap level', () => {
  it.each([
    ['a write past an array', 'int main(void){int a[5]; for(int i=0;i<=5;i++) a[i]=i; printf("%d\\n",a[2]);}'],
    ['a read past an array', 'int main(void){int a[3]={1,2,3}; int s=0; for(int i=0;i<=3;i++) s+=a[i]; printf("%d\\n",s>0);}'],
    ['a row overrun in a 2D array', 'int main(void){int g[3][4]={{0}}; for(int c=0;c<=4;c++) g[0][c]=c; printf("%d\\n",g[0][1]);}'],
    ['an array passed to a function', 'void fill(int *p,int n){for(int i=0;i<=n;i++) p[i]=i;} int main(void){int a[5]; fill(a,5); printf("%d\\n",a[2]);}'],
    ['a pointer walking past the end', 'int main(void){int a[4]={1,2,3,4}; int s=0; for(int *p=a;p<=a+4;p++) s+=*p; printf("%d\\n",s>0);}'],
    ['a write past malloc', 'int main(void){int *a=malloc(5*sizeof *a); if(!a) return 1; for(int i=0;i<=5;i++) a[i]=i; printf("%d\\n",a[2]); free(a);}'],
    ['a NULL read', 'int main(void){int *p=NULL; printf("%d\\n",*p);}'],
    ['a signed overflow', 'int main(void){int a=INT_MAX; a=a+1; printf("%d\\n",a<0);}'],
    ['a shift by the width', 'int main(void){unsigned m=1u; int c=32; printf("%u\\n",m<<c);}'],
  ])('stops on %s', async (_name, code) => {
    expect((await run(code, 'O0')).outcome).toBe('ok');
    expect((await run(code, 'trap')).outcome).toBe('crash');
  });

  it('shows a variable that was never set', async () => {
    const code = 'int main(void){int a[3]; a[0]=1; int s=0; for(int i=0;i<3;i++) s+=a[i]; printf("%d\\n",s);}';
    expect((await run(code, 'trap')).stdout).not.toBe((await run(code, 'O0')).stdout);
  });

  it.each([
    ['an array used to its last cell', 'int main(void){int a[5]; for(int i=0;i<5;i++) a[i]=i*i; printf("%d\\n",a[4]);}', '16\n'],
    ['a pointer that stops one past the end', 'int main(void){int a[4]={1,2,3,4}; int s=0; for(int *p=a;p<a+4;p++) s+=*p; printf("%d\\n",s);}', '10\n'],
    ['an unsigned wrap', 'int main(void){unsigned a=0; a--; printf("%u\\n",a);}', '4294967295\n'],
    [
      'a list on the heap',
      'struct N{int v;struct N*n;}; int main(void){struct N*h=NULL; for(int i=0;i<3;i++){struct N*x=malloc(sizeof *x); if(!x) return 1; x->v=i;x->n=h;h=x;} for(struct N*p=h;p;p=p->n) printf("%d",p->v); while(h){struct N*n=h->n; free(h); h=n;} printf("\\n");}',
      '210\n',
    ],
  ])('lets %s run', async (_name, code, stdout) => {
    expect(await run(code, 'trap')).toMatchObject({ outcome: 'ok', stdout });
  });
});
