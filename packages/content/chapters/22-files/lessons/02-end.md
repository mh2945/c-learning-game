# 끝까지 읽기

파일의 끝은 **읽어 보아야** 압니다. 읽는 함수가 내놓은 값을 보고 멈춥니다.

- `fgets`는 더 읽을 것이 없으면 `NULL`을 내놓습니다.
- `fscanf`는 채운 변수의 수를 내놓습니다. 바란 수와 다르면 멈춥니다.
- `fgetc`는 글자 하나를 내놓고, 끝이면 `EOF`를 내놓습니다.

```c
// === roster.txt ===
wind 3
rain 7
// === main.c ===
#include <stdio.h>

int main(void) {
    FILE *in = fopen("roster.txt", "r");
    if (in == NULL) {
        fprintf(stderr, "명부가 없습니다\n");
        return 1;
    }
    char name[20];
    int floor;
    int sum = 0;
    while (fscanf(in, "%19s %d", name, &floor) == 2) {
        sum += floor;
    }
    fclose(in);
    printf("%d\n", sum);
    return 0;
}
```

`10`이 찍힙니다. `fgetc`의 값은 `char`가 아니라 **`int`**에 담습니다. `EOF`는 어떤 글자와도 겹치지 않도록 정한 값이라, `char`에 담으면 글자와 구별하지 못할 수 있습니다.

## feof로 돌지 않는다

`feof(in)`은 **이미 끝을 만났는지** 알려 줍니다. 읽을 것이 남았는지를 미리 알려 주지 않습니다.

```text
while (!feof(in)) {
    fscanf(in, "%d", &n);
    printf("%d ", n);
}
```

파일에 `1 2`와 개행이 있으면 `1 2 2`가 찍힙니다. `2`를 읽었을 때는 뒤에 개행이 남아 아직 끝을 만나지 않았으므로 한 바퀴 더 돕니다. 그때는 읽지 못해 `n`에 옛 값이 그대로 남습니다. 그래서 읽는 함수가 내놓은 값으로 돕니다.

`feof`와 `ferror`는 반복이 끝난 **다음에** 까닭을 알고 싶을 때 씁니다. `feof`가 참이면 끝까지 읽은 것이고, `ferror`가 참이면 읽거나 쓰다가 잘못된 것입니다.

## 안내는 stderr로

화면으로 나가는 길은 둘입니다. `printf`가 쓰는 `stdout`은 결과를, `stderr`는 안내를 보내는 길입니다. 나누어 두면 결과만 파일에 모을 때 안내가 섞이지 않습니다. `main`이 `0`이 아닌 값을 내놓으면 일을 마치지 못했다는 뜻입니다.
