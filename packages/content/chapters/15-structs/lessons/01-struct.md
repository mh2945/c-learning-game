# 값을 하나로 묶기

제자 한 사람을 나타내려면 이름, 나이, 내공이 함께 필요합니다. 변수 셋을 따로 두면 사람이 늘 때마다 셋씩 늘고, 어느 이름과 어느 내공이 짝인지도 코드에 드러나지 않습니다. **구조체**는 서로 다른 형의 값을 한 묶음으로 만든 새 자료형입니다.

```c
#include <stdio.h>

struct Disciple {
    char name[20];
    int age;
    double qi;
};

int main(void) {
    struct Disciple hero = {"mubaek", 17, 32.5};
    hero.age++;
    hero.qi = hero.qi * 2;
    printf("%s %d %.1f\n",
           hero.name, hero.age, hero.qi);
    return 0;
}
```

출력은 `mubaek 18 65.0`입니다.

## 정의

`struct Disciple { ... };`는 변수를 만드는 것이 아니라 **묶음의 모양**을 정합니다. 안에 적은 `name`, `age`, `qi`를 **멤버**라고 합니다. 닫는 중괄호 뒤에 세미콜론이 꼭 있어야 합니다. 보통 함수 밖, 파일의 위쪽에 적어 모든 함수가 쓰게 합니다.

정의한 뒤에는 `struct Disciple`이 `int`처럼 형의 이름이 됩니다. `struct Disciple hero;`라고 선언해야 비로소 변수가 생깁니다.

## 멤버 쓰기

`hero.age`처럼 변수 이름 뒤에 점과 멤버 이름을 적습니다. `hero.age`는 보통 `int` 변수와 똑같이 쓸 수 있습니다. 입력을 받을 때도 `scanf("%d", &hero.age)`입니다. `name`은 배열이므로 `scanf("%19s", hero.name)`처럼 `&` 없이 넘깁니다.

초기화는 중괄호 안에 멤버의 **차례대로** 값을 적습니다. 적게 적으면 나머지 멤버는 0이 되지만, 빠뜨린 것이 아닌지 컴파일러가 경고합니다. 모두 0에서 시작하려면 `{0}`이라고 적습니다. 이름을 밝혀 `{.name = "dohwa", .qi = 12.0}`처럼 적으면 차례를 외우지 않아도 되고, 적지 않은 멤버는 경고 없이 0이 됩니다.

## 통째로 복사됩니다

배열과 달리 구조체는 `=`로 한 번에 대입할 수 있습니다. 모든 멤버가 복사되고, 안에 든 배열도 함께 복사됩니다.

```c
#include <stdio.h>

struct Disciple {
    char name[20];
    int age;
};

int main(void) {
    struct Disciple first = {"dohwa", 15};
    struct Disciple second = first;
    second.age = 16;
    second.name[0] = 'D';
    printf("%s %d\n", first.name, first.age);
    printf("%s %d\n", second.name, second.age);
    return 0;
}
```

`dohwa 15`와 `Dohwa 16`이 찍힙니다. `second`는 따로 있는 묶음이라 고쳐도 `first`는 그대로입니다.

하지만 `first == second`처럼 견줄 수는 없습니다. 컴파일 오류입니다. 같은지 보려면 멤버를 하나씩 견줍니다. 이름은 `strcmp`로 견줍니다.
