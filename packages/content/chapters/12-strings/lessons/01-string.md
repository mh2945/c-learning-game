# 끝이 있는 글자 줄

C에는 글을 담는 형이 따로 없습니다. `char` 칸을 이어 놓은 배열에 글자를 하나씩 담고, 어디서 끝나는지 표시를 하나 남깁니다. 이렇게 만든 글자 줄을 **문자열**이라고 합니다.

```c
#include <stdio.h>

int main(void) {
    char name[] = "jeomso";
    char seal[4] = {'C', '1', '2', '\0'};
    printf("%s %s\n", name, seal);
    printf("%zu\n", sizeof(name));
    name[0] = 'J';
    name[4] = '\0';
    printf("%s\n", name);
    return 0;
}
```

출력은 `jeomso C12`, `7`, `Jeom`입니다.

## 널 문자

`"jeomso"`는 여섯 글자인데 `sizeof(name)`은 7입니다. 큰따옴표로 적은 글자 뒤에 **널 문자** `'\0'`이 하나 더 들어가기 때문입니다. 널 문자는 값이 0인 글자이고, 문자열이 여기서 끝난다는 표시입니다. 숫자 글자 `'0'`은 값이 48인 다른 글자입니다.

`%s`는 첫 글자부터 널 문자를 만날 때까지 찍습니다. 그래서 중간에 널 문자를 넣으면 뒤의 글자가 배열에 남아 있어도 거기서 끝납니다. 배열의 크기는 **글자 수보다 적어도 하나 커야** 합니다.

널 문자가 없으면 `%s`는 배열의 끝을 지나서도 계속 읽습니다. 이것은 미정의 동작이고, 이 게임에서는 그 자리에서 멈춥니다.

## 끝까지 세기

널 문자가 나올 때까지 걸으면 글자 수를 셀 수 있습니다. 칸 수를 따로 들고 다니지 않아도 됩니다.

```c
#include <stdio.h>

int main(void) {
    char code[20] = "gate-27b";
    int length = 0;
    int digits = 0;
    for (int i = 0; code[i] != '\0'; i++) {
        length++;
        if (code[i] >= '0' && code[i] <= '9') {
            digits++;
        }
    }
    printf("%d글자, 숫자 %d개\n", length, digits);
    return 0;
}
```

`8글자, 숫자 2개`가 찍힙니다. 글자도 값이 있는 정수라서 견줄 수 있습니다. `'0'`부터 `'9'`까지는 값이 차례로 이어지므로 두 끝과 견주면 숫자인지 알 수 있습니다.

## 문자열 리터럴

코드에 `"gate"`처럼 큰따옴표로 적은 글을 **문자열 리터럴**이라고 합니다. 쓰는 자리에 따라 뜻이 다릅니다.

```c
#include <stdio.h>

int main(void) {
    char copy[] = "lantern";
    const char *label = "lantern";
    copy[0] = 'L';
    printf("%s %s\n", copy, label);
    label = "gate";
    puts(label);
    return 0;
}
```

- `char copy[] = "lantern";`은 글자를 **복사해** 새 배열을 채웁니다. 내 칸이므로 고쳐도 됩니다.
- `const char *label = "lantern";`은 리터럴의 첫 글자를 **가리킵니다**. 리터럴을 고치는 것은 미정의 동작이므로 `const`로 받아 실수를 막습니다. 다른 문자열을 가리키게 바꾸는 것은 됩니다.

출력은 `Lantern lantern`과 `gate`입니다. `puts`는 문자열 하나를 찍고 줄을 바꿉니다.

이름 여러 개는 `const char *names[3] = {"bi", "geup", "seo"};`처럼 포인터의 배열에 담습니다. `names[1]`은 `"geup"`의 첫 글자를 가리키고, `names[1][0]`은 그 글자 `'g'`입니다. 입력을 받아 채울 이름이라면 `char names[3][20]`처럼 한 줄이 이름 하나인 2차원 배열을 씁니다.

작은따옴표와 큰따옴표는 다릅니다. `'a'`는 글자 하나의 값이고, `"a"`는 널 문자까지 두 칸짜리 문자열입니다. 한글은 한 글자가 여러 바이트를 차지하므로, 한 칸씩 다루는 이 장의 문제는 영문자와 숫자와 기호만 씁니다.
