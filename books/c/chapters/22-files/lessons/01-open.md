# 파일에 남기기

변수는 프로그램이 끝나면 사라집니다. **파일**에 적은 것은 남습니다.

```c
#include <stdio.h>

int main(void) {
    FILE *out = fopen("roster.txt", "w");
    if (out == NULL) {
        printf("열지 못했습니다\n");
        return 1;
    }
    fprintf(out, "%s %d\n", "wind", 3);
    fprintf(out, "%s %d\n", "rain", 7);
    fclose(out);
    printf("적었습니다\n");
    return 0;
}
```

화면에는 `적었습니다`만 찍히고, `wind 3`과 `rain 7`은 `roster.txt`에 남습니다. 직접 실행하면 결과 아래에 **남긴 파일**이 보입니다.

- `fopen(이름, 방식)`은 파일을 열고 `FILE *`를 내놓습니다. 열지 못하면 `NULL`이므로 **쓰기 전에 꼭 확인합니다.**
- `fprintf`는 맨 앞에 파일을 받는 것만 빼면 `printf`와 같습니다.
- `fclose`는 파일을 닫습니다. 적은 글은 메모리에 모였다가 한꺼번에 나갑니다. 닫지 않은 채 프로그램이 멈추면 잃을 수 있습니다.

## 여는 방식

- `"r"`: 읽습니다. 파일이 없으면 `NULL`입니다.
- `"w"`: 처음부터 새로 씁니다. 있던 내용은 **여는 순간** 사라집니다.
- `"a"`: 있던 내용 뒤에 이어 씁니다.

`"w"`와 `"a"`는 파일이 없으면 새로 만듭니다.

## 한 줄씩 읽기

```c
// === roster.txt ===
wind 3
rain 7
// === main.c ===
#include <stdio.h>

int main(void) {
    FILE *in = fopen("roster.txt", "r");
    if (in == NULL) {
        return 1;
    }
    char line[40];
    while (fgets(line, sizeof(line), in) != NULL) {
        printf("> %s", line);
    }
    fclose(in);
    return 0;
}
```

`> wind 3`과 `> rain 7`이 찍힙니다. 12장의 `fgets`에 `stdin` 대신 파일을 넘긴 것입니다.

이 게임에서 여는 파일은 한 번 실행하는 동안만 있는 연습용이며, 컴퓨터의 진짜 파일은 건드리지 않습니다. 내 컴퓨터에서 실행하면 프로그램이 있는 폴더에 파일이 생깁니다.
