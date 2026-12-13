# 그릇의 크기

문자열을 다른 배열로 옮기거나 뒤에 이어 붙일 때, C는 받는 배열이 충분히 큰지 살펴 주지 않습니다. 넘친 글자는 이웃한 메모리를 덮습니다. 글자를 받아 담는 배열을 **버퍼**라고 하고, 이렇게 넘치는 것을 버퍼 넘침이라고 합니다.

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char from[] = "cheongun";
    char box[16];
    strcpy(box, from);
    strcat(box, "-mun");
    printf("%s %zu\n", box, strlen(box));
    return 0;
}
```

이 예제는 `cheongun-mun 12`를 찍습니다.

## strcpy와 strcat

- `strcpy(box, from)`은 `from`의 글자를 널 문자까지 `box`로 옮깁니다. 받는 쪽이 앞입니다.
- `strcat(box, "-mun")`은 `box`의 널 문자 자리부터 이어 씁니다. 그래서 `box`에는 이미 문자열이 들어 있어야 합니다. 빈 문자열에서 시작하려면 `char box[16] = "";`처럼 선언합니다.

둘 다 `box`가 몇 칸인지 모릅니다. 쓰기 전에 직접 재야 합니다. 옮길 때는 `strlen(from) + 1`칸이, 이어 붙일 때는 두 길이를 더한 값에 1을 더한 칸이 필요합니다. 1은 널 문자의 자리입니다. 자리가 모자라면 미정의 동작이고, 이 게임에서는 그 자리에서 멈춥니다.

`box = from;`은 배열이라서 컴파일 오류입니다. `char *p = from;`은 되지만 글자를 옮긴 것이 아니라 같은 배열을 함께 가리킵니다.

## snprintf: 크기를 아는 복사

`snprintf`는 화면 대신 버퍼에 찍는 `printf`입니다. 둘째 인자로 버퍼의 크기를 받아, 널 문자까지 그 크기를 넘지 않게 씁니다.

```c
#include <stdio.h>

int main(void) {
    char name[] = "cheongun";
    char tag[8];
    int need = snprintf(tag, sizeof(tag), "%s", name);
    printf("%s %d\n", tag, need);
    char line[32];
    snprintf(line, sizeof(line), "%s:%d", name, 90);
    printf("%s\n", line);
    return 0;
}
```

8칸짜리 `tag`에는 7글자와 널 문자가 들어가므로 `cheongu 8`이 찍힙니다. 돌아온 8은 **다 담으려면 필요한 글자 수**입니다. 이 값이 버퍼의 크기보다 작지 않으면 잘렸다는 뜻입니다. 둘째 줄은 `cheongun:90`입니다. 여러 조각을 한 번에 이어 붙이고 수를 글자로 바꾸는 데에도 좋습니다.

복사할 때는 `snprintf(to, sizeof(to), "%s", from)`을 권합니다. 이름이 비슷한 `strncpy`는 글자가 꽉 차면 널 문자를 붙이지 않으므로 쓰지 않는 편이 좋습니다.

## 함수에 넘길 때는 크기도 함께

매개변수로 받은 `char *to`는 포인터입니다. 함수 안에서 `sizeof(to)`는 배열의 크기가 아니라 포인터의 크기이고, 이 게임에서는 4입니다. 그래서 크기를 따로 넘깁니다.

```text
void copyTag(char *to, int size, const char *from) {
    // sizeof(to)가 아니라 넘겨받은 size입니다
    snprintf(to, size, "%s", from);
}
```

부를 때는 배열을 선언한 쪽에서 `copyTag(tag, sizeof(tag), name);`으로 씁니다. `fgets`가 크기를 받는 까닭도 같습니다. 크기를 받지 않던 옛 함수 `gets`는 넘침을 막을 길이 없어 C11에서 빠졌습니다.
