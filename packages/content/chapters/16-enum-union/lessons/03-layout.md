# 빈칸과 비트

구조체의 크기는 멤버의 크기를 더한 값과 다를 때가 많습니다. 메모리를 들여다보는 장이니 그 까닭을 알아봅니다.

```c
#include <stdio.h>

struct Loose {
    char mark;
    int price;
    char grade;
};

struct Tight {
    int price;
    char mark;
    char grade;
};

int main(void) {
    printf("%zu\n", sizeof(struct Loose));
    printf("%zu\n", sizeof(struct Tight));
    return 0;
}
```

멤버를 더하면 둘 다 6바이트이지만, 이 게임에서는 `12`와 `8`이 찍힙니다.

## 정렬과 빈칸

컴퓨터는 4바이트짜리 `int`를 4의 배수인 주소에서 가장 잘 읽습니다. 이렇게 형마다 놓일 수 있는 자리를 정한 것을 **정렬**이라고 합니다. 컴파일러는 정렬을 맞추려고 멤버 사이에 쓰지 않는 바이트를 끼워 넣습니다. 이것이 빈칸(패딩)입니다.

이 게임에서는 `char`는 어디에나, `int`는 4의 배수에, `double`은 8의 배수에 놓입니다.

- `struct Loose`: `mark` 1바이트, 빈칸 3, `price` 4, `grade` 1, 그리고 끝에 빈칸 3을 더해 12입니다.
- `struct Tight`: `price` 4, `mark` 1, `grade` 1, 끝에 빈칸 2를 더해 8입니다.

끝에도 빈칸을 두는 까닭은 배열로 늘어놓았을 때 다음 칸의 `int`도 4의 배수에 오게 하려는 것입니다. 그래서 구조체의 크기는 가장 까다로운 멤버의 정렬의 배수가 됩니다.

멤버의 차례는 컴파일러가 바꾸지 않습니다. 큰 것부터 적으면 빈칸이 줄어듭니다. 빈칸의 크기는 환경마다 다를 수 있으므로, 크기를 손으로 더해 쓰지 말고 언제나 `sizeof`로 물어보십시오.

## 비트 필드

3장에서는 비트 하나하나를 시프트와 마스크로 다뤘습니다. 구조체에서는 멤버가 **몇 비트를 쓸지** 정할 수 있습니다.

```c
#include <stdio.h>

struct Memo {
    unsigned int floor : 5;
    unsigned int guards : 2;
    unsigned int lit : 1;
};

int main(void) {
    struct Memo memo = {0};
    int more = 6;
    memo.floor = 30;
    memo.lit = 1;
    memo.guards = more;
    printf("%d %d ", memo.floor, memo.guards);
    printf("%d\n", memo.lit);
    printf("%zu\n", sizeof(memo));
    return 0;
}
```

출력은 `30 2 1`과 `4`입니다. 멤버 셋이 `unsigned int` 하나 안에 나란히 들어갔습니다.

- 5비트에는 0부터 31까지, 2비트에는 0부터 3까지 담깁니다. 비트가 `n`개이면 2를 `n`번 곱한 값보다 작은 수까지입니다.
- 넘치는 값은 아래쪽 비트만 남습니다. 6은 이진수로 110이라 2비트에는 10, 곧 2가 남았습니다. 실행 중에는 아무도 알려 주지 않으므로 넣기 **전에** 범위를 검사하십시오.
- `unsigned`를 빠뜨리지 마십시오. `int guards : 3`이면 맨 위 비트가 부호로 쓰여, 7을 넣어도 -1로 읽힙니다.
- 비트 필드에는 주소가 없습니다. `&memo.floor`는 컴파일 오류라서 `scanf`로 바로 읽을 수 없습니다. `int` 변수에 읽은 뒤 대입하십시오.

비트가 어떤 차례로 놓이는지는 환경마다 다릅니다. 한 프로그램 안에서 작은 값을 모아 둘 때 쓰고, 다른 컴퓨터와 주고받는 자료의 모양을 정하는 데에는 쓰지 마십시오.
