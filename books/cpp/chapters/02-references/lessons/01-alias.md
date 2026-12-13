# 별명으로 부르기

C에서 함수가 부른 쪽의 변수를 바꾸려면 주소를 넘기고 `*`를 붙였습니다. C++에는 더 간단한 길이 있습니다. 변수에 별명을 붙이는 **참조**입니다.

```cpp
#include <iostream>

int main() {
    int hp = 70;
    int &health = hp;
    health = 55;
    std::cout << hp << ' ' << health << '\n';
    return 0;
}
```

`55 55`가 찍힙니다. `int &health = hp;`는 새 변수를 만들지 않습니다. `hp`라는 변수에 `health`라는 이름을 하나 더 붙입니다. 그래서 어느 이름으로 바꾸어도 같은 변수가 바뀝니다.

- **누구의 별명인지** 선언할 때 정해야 합니다. `int &health;`만 적으면 컴파일 오류입니다.
- 한 번 정한 주인은 바꿀 수 없습니다. 뒤에 `health = other;`라고 적으면 별명을 옮기는 것이 아니라, `hp`에 `other`의 값을 넣습니다.

## 함수가 받는 별명

매개변수를 참조로 적으면, 함수 안의 이름이 부른 쪽 변수의 별명이 됩니다.

```cpp
#include <iostream>

void trade(int &a, int &b) {
    int kept = a;
    a = b;
    b = kept;
}

int main() {
    int mine = 3;
    int his = 8;
    trade(mine, his);
    std::cout << mine << ' ' << his << '\n';
    return 0;
}
```

`8 3`이 찍힙니다. 부를 때 `&`를 붙이지 않고, 함수 안에서 `*`도 쓰지 않습니다. 값으로 받았다면 사본만 바뀌었을 것입니다.

별명에는 주인이 있어야 하므로 **변수**를 넘겨야 합니다. `trade(mine, 8)`은 컴파일 오류입니다. 그리고 부르는 줄만 보아서는 `mine`이 바뀌는지 알 수 없습니다. 함수의 선언에 `&`가 있는지 살피십시오.

## 바꾸지 않겠다는 약속

구조체를 값으로 받으면 통째로 복사합니다. 읽기만 할 것이라면 `const`를 붙인 참조로 **빌려** 봅니다.

```cpp
#include <iostream>

struct Blade {
    char name[20];
    int power;
};

int score(const Blade &blade) {
    return blade.power * 2;
}

int main() {
    Blade mine = {"neon", 30};
    std::cout << mine.name << ' ';
    std::cout << score(mine) << '\n';
    return 0;
}
```

`neon 60`이 찍힙니다. C++에서는 `struct Blade`라고 적지 않고 `Blade`만 적어도 형의 이름이 됩니다.

`const Blade &`로 받은 `blade`는 이 이름으로 바꿀 수 없습니다. 함수 안에서 `blade.power = 0;`이라고 적으면 컴파일 오류가 납니다. 바꾸지 않겠다고 약속했으므로 변수가 아닌 값도 받습니다. `int &`에는 `5`를 넘길 수 없지만 `const int &`에는 넘길 수 있습니다.

고르는 법은 간단합니다.

- 작은 값을 읽기만 하면 그냥 **값**으로 받습니다.
- 부른 쪽의 변수를 바꾸려면 `&`로 받습니다.
- 구조체처럼 큰 것을 읽기만 하면 `const`와 `&`로 받습니다.
