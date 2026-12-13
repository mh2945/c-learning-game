# 글에서 수 꺼내기

`"42"`는 글자 두 개와 널 문자이고, 42는 수입니다. 파일이나 명령으로 들어온 글을 셈에 쓰려면 먼저 수로 바꿔야 합니다. 이때 글이 정말 수인지도 함께 살핍니다.

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const char *text = "42nyang";
    char *rest = NULL;
    long price = strtol(text, &rest, 10);
    printf("%ld\n", price + 1);
    printf("[%s]\n", rest);
    return 0;
}
```

출력은 `43`과 `[nyang]`입니다.

## strtol

`strtol(text, &rest, 10)`은 `<stdlib.h>`에 있습니다. 앞의 공백을 건너뛰고, 수로 읽을 수 있는 데까지 읽어 `long`으로 돌려줍니다.

- 셋째 인자는 몇 진수로 읽을지입니다. 10진수이면 10, 16진수이면 16을 적습니다.
- 둘째 인자에는 포인터 변수의 **주소**를 넘깁니다. 함수가 그 변수에 "읽기를 멈춘 자리"를 적어 줍니다. 10장에서 배운, 부른 쪽의 변수를 바꾸는 방법입니다. 필요 없으면 `NULL`을 넘깁니다.

멈춘 자리를 보면 글이 수였는지 알 수 있습니다.

- `rest == text`이면 한 글자도 읽지 못했습니다. 이때 돌아오는 값은 0입니다.
- 빈 문자열이 아니고 `*rest == '\0'`이면 끝까지 모두 수였습니다.
- 그 밖에는 수 뒤에 다른 글자가 남았습니다.

비슷한 일을 하는 `atoi`도 있지만, 글이 수가 아니어도 0을 돌려줄 뿐이라 `"0"`과 구별할 수 없습니다. 여기에서는 `strtol`을 씁니다.

## sscanf

`sscanf`는 입력 대신 문자열에서 읽는 `scanf`입니다. 첫 인자가 읽을 문자열이고 나머지는 `scanf`와 같습니다. 꼴이 정해진 글을 나눌 때 편합니다.

```c
#include <stdio.h>

int main(void) {
    char line[] = "seol 15 80";
    char name[10];
    int age = 0;
    int score = 0;
    int got = sscanf(line, "%9s %d %d",
                     name, &age, &score);
    printf("%d: %s %d\n", got, name, age + score);
    got = sscanf("ara ten", "%9s %d", name, &age);
    printf("%d: %s\n", got, name);
    return 0;
}
```

`sscanf`도 **채운 변수의 개수**를 돌려줍니다. 첫 줄은 셋을 모두 채워 `3: seol 95`입니다. 둘째 줄은 이름만 읽고 수에서 멈추므로 `1: ara`입니다. 돌아온 개수를 살피지 않으면, 채워지지 않은 변수의 옛 값을 새 값으로 착각합니다. `%s`에는 버퍼보다 하나 작은 폭을 꼭 적습니다.

## 한 줄씩 읽고 나누기

입력을 `scanf`로 바로 읽으면, 글자가 잘못 들어왔을 때 그 글자가 입력에 남아 다음 읽기까지 망칩니다. 줄 단위로 받는 프로그램은 이렇게 두 걸음으로 나누는 편이 튼튼합니다.

1. `fgets`로 한 줄을 통째로 읽습니다.
2. `sscanf`나 `strtol`로 그 줄을 풀이하고, 꼴이 틀리면 그 줄만 버립니다.

틀린 줄이 들어와도 다음 줄은 멀쩡하게 읽힙니다.
