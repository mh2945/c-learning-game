# 고르는 식과 assert

매크로는 식 하나로 끝나는 것이 좋습니다. **조건 연산자**는 `if` 문이 하던 일을 식으로 합니다. `조건 ? 값1 : 값2`는 조건이 참이면 `값1`, 거짓이면 `값2`입니다.

```c
#include <stdio.h>

#define LARGER(a, b) ((a) > (b) ? (a) : (b))

int calls = 0;

int nextBlow(void) {
    calls++;
    return calls * 10;
}

int main(void) {
    printf("%d\n", LARGER(3, 8));
    int blow = LARGER(nextBlow(), 5);
    printf("%d, %d번 부름\n", blow, calls);
    return 0;
}
```

`8`이 찍히고, 다음 줄에는 `20, 2번 부름`이 찍힙니다. `LARGER`의 글에는 `a`가 두 번 나오므로 `nextBlow()`도 두 번 적힙니다. 비교할 때 한 번, 값을 낼 때 또 한 번 부릅니다. 값을 바꾸는 식(`i++`)이나 입력을 읽는 함수는 **변수에 먼저 담고 그 변수를 넘기십시오.** 함수로 쓸 수 있는 일은 함수로 쓰는 편이 안전합니다.

## assert

`<assert.h>`의 `assert(조건)`도 매크로입니다. 조건이 참이면 아무 일도 하지 않고, 거짓이면 어디에서 무엇이 어긋났는지 알리고 프로그램을 멈춥니다.

```c
#include <assert.h>
#include <stdio.h>

// count는 1 이상이어야 한다.
int average(int sum, int count) {
    assert(count > 0);
    return sum / count;
}

int main(void) {
    printf("%d\n", average(90, 3));
    return 0;
}
```

`30`이 찍힙니다. `average(90, 0)`으로 바꿔 부르면 이런 글을 남기고 멈춥니다. 글의 꼴은 환경마다 조금씩 다릅니다.

```text
Assertion failed: count > 0 (main.c: average: 6)
```

assert는 **내 코드의 실수**를 잡는 데 씁니다. 사용자가 잘못 적은 입력은 늘 있는 일이므로 `if`로 살피고 안내합니다.

`<assert.h>`를 포함하기 **전에** `#define NDEBUG`를 적으면 assert는 모두 아무 일도 하지 않는 글로 바뀝니다. 다 만든 프로그램에서 검사를 뺄 때 씁니다. 괄호 안의 글도 함께 사라지므로 `assert(++opened == 1);`처럼 값을 바꾸는 식을 넣으면 안 됩니다. 매크로에 넘긴 식은 두 번 계산될 수도, 한 번도 계산되지 않을 수도 있습니다.
