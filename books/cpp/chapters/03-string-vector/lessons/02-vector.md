# 자라는 배열

배열은 크기를 미리 정해야 했습니다. `std::vector`는 넣는 만큼 **자라는** 배열입니다. 꺾쇠 안에 담을 것의 형을 적습니다.

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> power = {30, 10};
    power.push_back(50);
    power[1] = 20;
    std::cout << power.size() << ": ";
    std::cout << power[0] << ' ';
    std::cout << power.back() << '\n';
    power.pop_back();
    std::cout << power.size() << '\n';
    return 0;
}
```

`3: 30 50`과 `2`가 찍힙니다.

- `push_back`은 맨 뒤에 넣고, `pop_back`은 맨 뒤를 뺍니다. `back`은 맨 뒤의 값입니다.
- 구조체의 벡터에는 `push_back({"neon", 60})`처럼 멤버의 값을 중괄호로 묶어 바로 넣을 수 있습니다.
- `std::vector<int> v;`는 **빈** 벡터입니다. 없는 칸에 `v[0] = 3;`이라고 넣을 수 없습니다. 먼저 `push_back`으로 칸을 늘립니다.
- `std::vector<int> v(3);`은 0이 든 칸 셋이고, `std::vector<int> v = {3};`은 3이 든 칸 하나입니다.

범위를 벗어난 인덱스와, 빈 벡터의 `back`과 `pop_back`은 배열처럼 미정의 동작입니다. 이 게임에서는 까닭을 알리고 멈춥니다. 꺼내기 전에 `empty()`로 살피십시오.

## 차례로 훑는 범위 for

처음부터 끝까지 훑을 때는 인덱스 없이 적습니다.

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> power = {3, 1, 2};
    for (int &p : power) {
        p *= 10;
    }
    int sum = 0;
    for (int p : power) {
        sum += p;
    }
    std::cout << power[0] << ' ' << sum << '\n';
    return 0;
}
```

`30 60`이 찍힙니다. 콜론의 오른쪽에서 값을 하나씩 꺼내 왼쪽 이름에 담습니다. 무엇으로 받을지는 함수의 매개변수와 똑같이 고릅니다.

- `int p`는 **사본**입니다. 바꾸어도 벡터는 그대로입니다.
- `int &p`는 칸의 **별명**입니다. 바꾸면 벡터가 바뀝니다.
- 글이나 구조체처럼 큰 것을 읽기만 할 때는 `const std::string &name`으로 받습니다.

배열과 `std::string`도 훑을 수 있습니다. 다만 함수가 `const int *`처럼 포인터로 받은 배열은 어디서 끝나는지 몰라 훑을 수 없습니다. 형은 `auto`에게 맡겨도 됩니다.

## 함수에 넘기기

벡터는 값으로 넘기면 통째로 복사됩니다. 배열과 다릅니다. 읽기만 하면 `const std::vector<int> &`로, 바꾸려면 `std::vector<int> &`로 받으십시오. 크기를 따로 넘기지 않아도 벡터가 제 크기를 압니다.

`size()`는 부호 없는 정수입니다. `int` 인덱스와 바로 견주면 경고가 나고, 빈 벡터에서 `size() - 1`은 아주 큰 수가 됩니다. 인덱스가 필요하면 `int n = power.size();`로 받아 두고 쓰십시오.
