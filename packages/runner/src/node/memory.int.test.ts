import { afterAll, describe, expect, it } from 'vitest';
import { createNodeRunner } from './index.ts';

// The memory checker (memory-runtime.ts) must stop a program that leaves the memory it was given, where the
// compiler alone cannot know the size: behind a pointer, in malloc's memory, inside a library function.
const runner = createNodeRunner();
afterAll(() => runner.dispose());

const HEAD = '#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\n';
const run = async (code: string, optLevel: 'O0' | 'trap', stdin = '') => {
  const resp = await runner.run({ code: HEAD + code, optLevel, stdin });
  if (!resp.compile.ok) throw new Error(JSON.stringify(resp.compile.diagnostics));
  return resp.results[0]!;
};
const main = (decl: string, rest: string) => `int main(void){ ${decl}\n${rest}\nreturn 0; }`; // `rest` is on line 6

const SIZES = '쓸 수 있는 인덱스는 0부터 4까지입니다.';
const NUL_SEAT = '배열에 널 문자가 들어갈 칸이 있는지 확인하십시오.';
const GONE = '지역 변수는 함수가 끝나면 사라집니다.';

const mistakes: Array<[string, string, string, string?]> = [
  [
    'a write past an array given to a function',
    'void fill(int *p,int n){\nfor(int i=0;i<=n;i++)p[i]=i;}\nint main(void){int a[5]; fill(a,5); printf("%d\\n",a[2]);}',
    `배열 범위 초과: 6번째 줄에서 20바이트 공간 밖에 값을 쓰려 했습니다. 4바이트 칸으로 세면 인덱스가 5인데, ${SIZES}`,
  ],
  [
    'a read before an array given to a function',
    'int before(int *p){\nreturn p[-1];}\nint main(void){int a[5]={0}; printf("%d\\n",before(a));}',
    `배열 범위 초과: 6번째 줄에서 20바이트 공간 밖의 값을 읽으려 했습니다. 4바이트 칸으로 세면 인덱스가 -1인데, ${SIZES}`,
  ],
  [
    'a global array behind a pointer',
    'int g[5];\nint at(int *p,int i){return p[i];}\nint main(void){printf("%d\\n",at(g,5));}',
    `배열 범위 초과: 6번째 줄에서 20바이트 공간 밖의 값을 읽으려 했습니다. 4바이트 칸으로 세면 인덱스가 5인데, ${SIZES}`,
  ],
  [
    'the pointer behind one variable',
    main('int x=3; int *p=&x;', 'printf("%d\\n",p[1]);'),
    '배열 범위 초과: 6번째 줄에서 4바이트 공간 밖의 값을 읽으려 했습니다. 4바이트 칸으로 세면 인덱스가 1인데, 쓸 수 있는 인덱스는 0뿐입니다.',
  ],
  [
    'an array whose size is a variable, given to a function',
    'void put(int *p,int i){\np[i]=1;}\nint main(void){int n=5; int a[n]; put(a,n); printf("%d\\n",a[0]);}',
    `배열 범위 초과: 6번째 줄에서 20바이트 공간 밖에 값을 쓰려 했습니다. 4바이트 칸으로 세면 인덱스가 5인데, ${SIZES}`,
  ],
  [
    'a write past malloc',
    main('int *p=malloc(20);', 'for(int i=0;i<=5;i++)p[i]=i; free(p);'),
    `할당 범위 초과: 6번째 줄에서 할당받은 20바이트 밖에 값을 쓰려 했습니다. 4바이트 칸으로 세면 인덱스가 5인데, ${SIZES}`,
  ],
  [
    'a number read past an array',
    'void read(int *p,int n){\nfor(int i=0;i<n;i++)scanf("%d",&p[i]);}\nint main(void){int a[2]; read(a,3); printf("%d\\n",a[0]);}',
    '배열 범위 초과: 6번째 줄에서 scanf 함수가 4바이트를 쓰려 했는데, 쓸 수 있는 자리는 0바이트입니다.',
    '1 2 3',
  ],
  [
    'a word read past malloc',
    main('char *p=malloc(4);', 'scanf("%9s",p); free(p);'),
    '할당 범위 초과: 6번째 줄에서 scanf 함수가 5바이트를 쓰려 했는데, 쓸 수 있는 자리는 4바이트입니다. 글자 뒤의 널 문자도 한 칸을 씁니다.',
    'moon',
  ],
  [
    'a read after free',
    main('int *p=malloc(20); p[0]=3; free(p);', 'printf("%d\\n",p[0]);'),
    '해제한 메모리 접근: 6번째 줄에서 이미 돌려준 메모리의 값을 읽으려 했습니다. free나 realloc에 넘긴 뒤에는 그 포인터를 쓰지 마십시오.',
  ],
  [
    'free twice',
    main('int *p=malloc(20); free(p);', 'free(p);'),
    '두 번 해제: 6번째 줄에서 이미 돌려준 메모리를 다시 돌려주려 했습니다. free 함수는 할당 한 번에 한 번만 부르십시오.',
  ],
  [
    'free of an array',
    main('int a[3]={0}; int *p=a;', 'free(p);'),
    '잘못된 해제: 6번째 줄에서 할당받은 메모리의 시작 주소가 아닌 포인터를 돌려주려 했습니다. malloc 함수가 준 주소를 그대로 넘기십시오.',
  ],
  [
    'free of the middle of malloc',
    main('int *p=malloc(20); p++;', 'free(p);'),
    '잘못된 해제: 6번째 줄에서 할당받은 메모리의 시작 주소가 아닌 포인터를 돌려주려 했습니다. malloc 함수가 준 주소를 그대로 넘기십시오.',
  ],
  [
    "strcpy with no room for the text's end",
    main('char b[5];', 'strcpy(b,"hello"); puts(b);'),
    '배열 범위 초과: 6번째 줄에서 strcpy 함수가 6바이트를 쓰려 했는데, 쓸 수 있는 자리는 5바이트입니다. 글자 뒤의 널 문자도 한 칸을 씁니다.',
  ],
  [
    'strcat past the array',
    main('char b[8]="hello";', 'strcat(b,"abc"); puts(b);'),
    '배열 범위 초과: 6번째 줄에서 strcat 함수가 9바이트를 쓰려 했는데, 쓸 수 있는 자리는 8바이트입니다. 글자 뒤의 널 문자도 한 칸을 씁니다.',
  ],
  [
    'sprintf past the array',
    main('char b[5]; int n=12345;', 'sprintf(b,"%d",n); puts(b);'),
    '배열 범위 초과: 6번째 줄에서 sprintf 함수가 6바이트를 쓰려 했는데, 쓸 수 있는 자리는 5바이트입니다. 글자 뒤의 널 문자도 한 칸을 씁니다.',
  ],
  [
    'a word longer than the array scanf fills',
    main('char b[4];', 'scanf("%s",b); puts(b);'),
    '배열 범위 초과: 6번째 줄에서 scanf 함수가 8바이트를 쓰려 했는데, 쓸 수 있는 자리는 4바이트입니다. 글자 뒤의 널 문자도 한 칸을 씁니다.',
    'gildong 7\n',
  ],
  [
    'scanf without an address',
    main('int x=0; int *p=(int *)x;', 'scanf("%d",p); printf("%d\\n",x);'),
    '잘못된 포인터: 6번째 줄에서 scanf 함수가 변수가 없는 주소에 값을 쓰려 했습니다. 변수 앞에 &를 붙였는지 확인하십시오.',
    '7\n',
  ],
  [
    'fgets told of more room than there is',
    main('char b[4];', 'fgets(b,10,stdin); puts(b);'),
    '배열 범위 초과: 6번째 줄에서 fgets 함수에 넘긴 크기는 10인데, 쓸 수 있는 자리는 4바이트입니다.',
    'gildong\n',
  ],
  [
    'memcpy past the array',
    main('int a[3]={0}; int b[5]={0};', 'memcpy(a,b,sizeof b); printf("%d\\n",a[0]);'),
    '배열 범위 초과: 6번째 줄에서 memcpy 함수가 20바이트를 쓰려 했는데, 쓸 수 있는 자리는 12바이트입니다.',
  ],
  [
    "strlen of characters without the text's end",
    main('char b[3]={97,98,99};', 'printf("%d\\n",(int)strlen(b));'),
    `문자열 오류: 6번째 줄에서 strlen 함수가 널 문자를 찾지 못하고 3바이트 공간의 끝을 지나쳤습니다. ${NUL_SEAT}`,
  ],
  [
    "printf of characters without the text's end",
    main('char b[3]={97,98,99};', 'printf("%s\\n",b);'),
    `문자열 오류: 6번째 줄에서 printf 함수가 널 문자를 찾지 못하고 3바이트 공간의 끝을 지나쳤습니다. ${NUL_SEAT}`,
  ],
  [
    "puts of characters without the text's end",
    main('char b[3]={97,98,99};', 'puts(b);'),
    `문자열 오류: 6번째 줄에서 puts 함수가 널 문자를 찾지 못하고 3바이트 공간의 끝을 지나쳤습니다. ${NUL_SEAT}`,
  ],
  [
    'the address of a local variable after its function',
    'int *lost(void){int x=3; int *q=&x; return q;}\nint main(void){int *p=lost(); printf("%d\\n",*p);}',
    `사라진 변수 접근: 6번째 줄에서 이미 끝난 함수의 지역 변수를 읽으려 했습니다. ${GONE}`,
  ],
  [
    'a local array given back as text',
    'char *lost(void){char b[9]="hi"; char *q=b; return q;}\nint main(void){char *p=lost(); puts(p);}',
    `사라진 변수 접근: 6번째 줄에서 puts 함수가 이미 끝난 함수의 지역 변수를 읽으려 했습니다. ${GONE}`,
  ],
  [
    'the address of a variable after its block',
    main('int *p; {int x=3; p=&x;}', 'printf("%d\\n",*p);'),
    '사라진 변수 접근: 6번째 줄에서 이미 끝난 블록의 변수를 읽으려 했습니다. 블록 안에서 선언한 변수는 블록이 끝나면 사라집니다.',
  ],
  [
    'an address far from every variable',
    main('int *p=malloc(20); p[0]=1;', 'printf("%d\\n",p[40000]);'),
    '잘못된 포인터: 6번째 줄에서 변수도 할당받은 메모리도 없는 주소의 값을 읽으려 했습니다. 포인터에 올바른 주소를 넣었는지 확인하십시오.',
  ],
  [
    'a local array larger than the stack',
    main('int i=0;', 'int a[1000000]; for(i=0;i<1000000;i++)a[i]=i; printf("%d\\n",a[5]);'),
    '스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오.',
  ],
  [
    'a local array a little larger than the stack',
    main('int i=0;', 'int a[300000]; for(i=0;i<300000;i++)a[i]=i; printf("%d\\n",a[5]);'),
    '스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오.',
  ],
  [
    'an array of a variable size larger than the stack',
    main('int n=1000000;', 'int a[n]; a[0]=1; printf("%d\\n",a[0]);'),
    '스택 오버플로: 재귀 호출이 끝나는지, 지역 배열이 너무 크지 않은지 확인하십시오.',
  ],
];

describe("a learner's run", () => {
  it.each(mistakes)('explains %s', async (_name, code, reason, stdin) => {
    const r = await run(code, 'O0', stdin);
    expect(r.outcome).toBe('crash');
    expect(r.crashReason).toBe(reason);
  });

  it('shows what the program printed before it stopped', async () => {
    const r = await run(main('int *p=malloc(4); printf("앞");', 'p[1]=1; puts("뒤"); free(p);'), 'O0');
    expect(r.outcome).toBe('crash');
    expect(r.stdout).toBe('앞');
  });
});

describe('a content check', () => {
  // -O2 may drop an access whose result nothing uses, so every program here prints what it read.
  it.each([
    [
      'an array passed to a function',
      'void fill(int *p,int n){for(int i=0;i<=n;i++)p[i]=i;} int main(void){int a[5]; fill(a,5); printf("%d\\n",a[2]);}',
    ],
    ['a pointer walking past the end', main('int a[4]={1,2,3,4}; int s=0;', 'for(int *p=a;p<=a+4;p++)s+=*p; printf("%d\\n",s>0);')],
    ['a write past malloc', main('int *p=malloc(20); int n=5;', 'for(int i=0;i<=n;i++)p[i]=i; printf("%d\\n",p[2]+p[5]); free(p);')],
    ['a read after free', main('int *p=malloc(20); p[0]=3; free(p);', 'printf("%d\\n",p[0]);')],
    ['free twice', main('int *p=malloc(20); printf("%p\\n",(void*)p); free(p);', 'free(p);')],
    ['text without its end', main('char b[3]={97,98,99};', 'printf("%s\\n",b);')],
    ['strcpy with no room', main('char b[5]; char *s=getenv("X"); if(!s)s="hello";', 'strcpy(b,s); puts(b);')],
  ])('stops on %s', async (_name, code) => {
    expect((await run(code, 'trap')).outcome).toBe('crash');
  });
});

describe('a right program', () => {
  const right: Array<[string, string, string, string?]> = [
    [
      'the string functions',
      main(
        'char a[12]; char b[6]; char t[]="하나,둘,셋"; char *end;',
        'strcpy(b,"hello"); strncpy(a,b,sizeof a); strcat(a," C"); strncat(a,"!!!!",2); printf("%s %d\\n",a,(int)strlen(a));' +
          'for(char *p=strtok(t,",");p;p=strtok(NULL,","))puts(p);' +
          'printf("%d %d %d\\n",strcmp("a","b")<0,strncmp("abc","abd",2),memcmp("ab","ab",2));' +
          'printf("%s %s %s\\n",strchr("a-b",\'-\'),strrchr("a-b-c",\'-\'),strstr("비급서","급"));' +
          'printf("%d %.1f %ld %s\\n",atoi("42"),atof("2.5"),strtol("7x",&end,10),end); char s[4]; snprintf(s,sizeof s,"%d",12345); puts(s);',
      ),
      'hello C!! 9\n하나\n둘\n셋\n1 0 0\n-b -c 급서\n42 2.5 7 x\n123\n',
    ],
    [
      'reading words, numbers and lines',
      main(
        'char name[8]; int n; double d; char c; long long big; char line[20];',
        'if(scanf("%7s %d %lf %c %lld",name,&n,&d,&c,&big)==5)printf("%s %d %.1f %c %lld\\n",name,n,d,c,big);' +
          'fgets(line,sizeof line,stdin); while(fgets(line,sizeof line,stdin))fputs(line,stdout);',
      ),
      'gildong 7 2.5 x 5000000000\n둘째 줄\n끝\n',
      'gildong 7 2.5 x 5000000000\n둘째 줄\n끝\n',
    ],
    [
      'malloc, calloc, realloc and a linked list',
      'struct Node{int v; struct Node *next;};\n' +
        main(
          'int *p=calloc(3,sizeof *p); int *q=realloc(p,6*sizeof *q); struct Node *head=NULL;',
          'q[5]=4; printf("%d %d\\n",q[2],q[5]); free(q); free(NULL);' +
            'for(int i=0;i<1000;i++){struct Node *n=malloc(sizeof *n); n->v=i; n->next=head; head=n;}' +
            'int s=0; while(head){struct Node *n=head->next; s+=head->v; free(head); head=n;} printf("%d\\n",s);',
        ),
      '0 4\n499500\n',
    ],
    [
      'qsort, a struct array and pointers to the end',
      'struct P{char n; int v;};\nstatic int by(const void *a,const void *b){return ((const struct P*)a)->v-((const struct P*)b)->v;}\n' +
        main('struct P a[3]={{97,3},{98,1},{99,2}};', 'qsort(a,3,sizeof a[0],by); for(struct P *p=a;p!=a+3;p++)putchar(p->n); puts("");'),
      'bca\n',
    ],
    [
      'characters without an end, printed by their count',
      main('char b[3]={97,98,99};', 'printf("%.3s %.*s\\n",b,2,b);'),
      'abc ab\n',
    ],
    [
      'a deep recursion and a new array on every turn',
      'int down(int n){int a[50]; for(int i=0;i<50;i++)a[i]=n+i; return n==0?a[3]:a[49]-a[0]+down(n-1);}\n' +
        main('int s=0;', 'printf("%d\\n",down(3000)); for(int n=1;n<200;n++){int a[n]; for(int i=0;i<n;i++)a[i]=i; s+=a[n-1];} printf("%d\\n",s);'),
      '147003\n19701\n',
    ],
    [
      'a million short-lived blocks',
      main('unsigned s=0;', 'for(int i=0;i<1000000;i++){int *p=malloc(100); if(!p)return 1; p[3]=i; s+=p[3]; free(p);} printf("%u\\n",s);'),
      '1783293664\n',
    ],
    [
      'more memory than there is',
      main('char *p=malloc(100000000);', 'if(p==NULL)puts("없음"); else{strcpy(p,"있음"); puts(p);} free(p);'),
      '없음\n',
    ],
    [
      'large blocks one after another',
      main('int ok=0;', 'for(int i=0;i<10;i++){char *p=malloc(30000000); if(p){p[29999999]=1; ok+=p[29999999];} free(p);} printf("%d\\n",ok);'),
      '10\n',
    ],
  ];
  it.each(right)('runs %s', async (_name, code, stdout, stdin) => {
    for (const level of ['O0', 'trap'] as const) {
      const r = await run(code, level, stdin);
      expect([level, r.outcome, r.stdout, r.crashReason, r.leak]).toEqual([level, 'ok', stdout, undefined, undefined]);
    }
  });

  it.each([
    ['NULL', 'int (*f)(int)=NULL;'],
    ['a function of another type', 'int (*f)(int)=(int (*)(int))add;'],
  ])('stops a call through a pointer to %s, naming the line', async (_name, decl) => {
    const r = await run(`int add(int a,int b){return a+b;}\n${main(decl, 'printf("%d\\n",f(3));')}`, 'O0');
    expect([r.outcome, r.crashReason]).toEqual(['crash', expect.stringMatching(/^잘못된 함수 포인터: 7번째 줄에서 /)]);
  });

  it('hands out memory that holds nothing useful, unless calloc was asked', async () => {
    const r = await run(
      main('int *p=malloc(12); int *q=calloc(3,4);', 'printf("%d %d\\n",p[0]==0||p[2]==0,q[2]); p[1]=5; int *w=realloc(p,20); printf("%d %d\\n",w[1],w[4]==0); free(q); free(w);'),
      'O0',
    );
    expect([r.outcome, r.stdout]).toEqual(['ok', '0 0\n5 0\n']);
  });

  const ONE = '다 쓴 메모리는 free 함수로 돌려주십시오.';
  const leaks: Array<[string, string, string]> = [
    [
      'one block',
      main('int *p=malloc(20); p[0]=1;', 'printf("%d\\n",p[0]);'),
      `돌려주지 않은 메모리: 5번째 줄에서 할당받은 20바이트를 끝까지 돌려주지 않았습니다. ${ONE}`,
    ],
    [
      'the first of several, by the line that asked for it',
      'int *make(int n){\nreturn malloc(n*sizeof(int));}\nint main(void){\nint *kept=make(1); free(kept);\nfor(int i=1;i<4;i++)make(i);\nreturn 0;}',
      `돌려주지 않은 메모리: 끝까지 돌려주지 않은 것이 3개, 모두 24바이트입니다. 처음 것은 6번째 줄에서 할당받았습니다. ${ONE}`,
    ],
    [
      'the block realloc gave',
      main('int *p=malloc(4);', 'p=realloc(p,40); p[9]=1;'),
      `돌려주지 않은 메모리: 6번째 줄에서 할당받은 40바이트를 끝까지 돌려주지 않았습니다. ${ONE}`,
    ],
    [
      'a block left by exit in the middle',
      main('char *p=malloc(8); strcpy(p,"끝");', 'puts(p); exit(3);'),
      `돌려주지 않은 메모리: 5번째 줄에서 할당받은 8바이트를 끝까지 돌려주지 않았습니다. ${ONE}`,
    ],
    [
      'a block asked for after many others, without its line',
      main('for(int i=0;i<5000;i++)free(malloc(8));', 'if(malloc(8)==NULL)return 1;'),
      `돌려주지 않은 메모리: 할당받은 8바이트를 끝까지 돌려주지 않았습니다. ${ONE}`,
    ],
  ];
  it.each(leaks)('says what was never given back: %s', async (_name, code, leak) => {
    const r = await run(code, 'O0');
    expect([r.outcome, r.leak]).toEqual(['ok', leak]);
  });

  it('says nothing of leaks when all was given back, or when the program was stopped', async () => {
    const tidy = await run(main('int *p=malloc(20); p[0]=1;', 'printf("%d\\n",p[0]); free(p);'), 'O0');
    expect([tidy.outcome, tidy.leak]).toEqual(['ok', undefined]);
    const stopped = await run(main('int *p=malloc(20);', 'p[5]=1;'), 'O0');
    expect([stopped.outcome, stopped.leak]).toEqual(['crash', undefined]);
  });

  it('runs fifty million array accesses behind a pointer within the limit', async () => {
    const r = await run(
      'unsigned sum(int *a,int n){unsigned s=0; for(int i=0;i<n;i++)s+=a[i]; return s;}\n' +
        'int main(void){static int a[1000]; unsigned s=0; for(int i=0;i<1000;i++)a[i]=i; for(int k=0;k<50000;k++)s+=sum(a,1000); printf("%u\\n",s);}',
      'O0',
    );
    expect([r.outcome, r.stdout]).toEqual(['ok', `${(499500 * 50000) % 2 ** 32}\n`]);
  });
});
