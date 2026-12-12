# 주소로 건네기

구조체도 함수에 넘길 수 있습니다. 이때도 9장의 규칙이 그대로입니다. **값이 복사되어** 건너갑니다. 그래서 함수 안에서 멤버를 고쳐도 부른 쪽의 구조체는 바뀌지 않습니다. 고치려면 주소를 넘깁니다.

```c
#include <stdio.h>

struct Disciple {
    char name[20];
    int qi;
};

void train(struct Disciple *who, int gain) {
    who->qi += gain;
}

void show(const struct Disciple *who) {
    printf("%s %d\n", who->name, who->qi);
}

int main(void) {
    struct Disciple hero = {"mubaek", 40};
    train(&hero, 15);
    show(&hero);
    return 0;
}
```

출력은 `mubaek 55`입니다.

## 화살표

`who`는 구조체가 아니라 구조체의 **주소**입니다. 그래서 먼저 따라간 다음 멤버를 골라야 합니다. 그대로 적으면 `(*who).qi`입니다. 점이 별표보다 먼저 묶이므로 괄호가 꼭 필요합니다. `*who.qi`는 컴파일 오류입니다.

자주 쓰는 일이라 짧은 표기가 따로 있습니다. `who->qi`는 `(*who).qi`와 똑같은 뜻입니다.

- 왼쪽이 구조체 변수이면 점: `hero.qi`
- 왼쪽이 구조체의 주소이면 화살표: `who->qi`

헷갈려도 걱정하지 마십시오. 바꿔 쓰면 컴파일러가 알려 줍니다.

주소는 `NULL`일 수도 있습니다. 찾는 함수가 돌려준 주소라면 `who->qi`를 쓰기 전에 `NULL`인지 먼저 봅니다. 화살표도 역참조입니다.

## 읽기만 할 때는 const

`show`는 고치지 않으므로 `const struct Disciple *`로 받았습니다. 값으로 받아도 되지만, 구조체가 크면 부를 때마다 모든 멤버를 복사해야 합니다. 주소는 구조체가 아무리 커도 이 게임에서 4바이트입니다. 그래서 읽기만 하는 함수에는 `const`를 붙인 주소를 넘기는 일이 많습니다.

## 구조체를 돌려주기

`return`으로 내놓을 수 있는 값은 하나이지만, 그 하나가 구조체일 수 있습니다. 값 여러 개를 한 번에 돌려주는 또 다른 방법입니다.

```c
#include <stdio.h>

struct Time {
    int min;
    int sec;
};

struct Time split(int seconds) {
    struct Time t = {seconds / 60, seconds % 60};
    return t;
}

int main(void) {
    struct Time lap = split(200);
    printf("%d분 %d초\n", lap.min, lap.sec);
    return 0;
}
```

`3분 20초`가 찍힙니다. 지역 변수 `t`는 사라지지만 **값이 복사되어** 나오므로 괜찮습니다. 위험한 것은 `t`의 주소를 돌려주는 것입니다.

돌려받은 구조체는 대입해야 남습니다. `grow(hero);`라고만 쓰면 고친 사본이 버려지므로 `hero = grow(hero);`라고 적으십시오.
