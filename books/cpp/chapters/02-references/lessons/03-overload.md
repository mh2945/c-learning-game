# 이름 하나에 초식 여럿

C에서는 함수 하나에 이름 하나였습니다. 수를 찍는 함수와 글자를 찍는 함수의 이름을 달리 지어야 했습니다. C++에서는 **매개변수가 다르면** 이름이 같은 함수를 여럿 둘 수 있습니다. 함수 오버로딩이라고 합니다.

```cpp
#include <iostream>

void tag(int count) {
    std::cout << count << "개\n";
}

void tag(double weight) {
    std::cout << weight << "근\n";
}

void tag(char grade) {
    std::cout << grade << "등급\n";
}

int main() {
    tag(3);
    tag(2.5);
    tag('A');
    return 0;
}
```

`3개`, `2.5근`, `A등급`이 차례로 찍힙니다. 컴파일러가 넘긴 값의 **형과 개수**를 보고 가장 잘 맞는 함수를 고릅니다. 프로그램이 도는 동안이 아니라 컴파일할 때 정해집니다.

- `'A' + 1`은 계산하면서 `int`가 되므로 `tag('A' + 1)`은 `66개`를 찍습니다.
- **반환형만** 다른 함수는 둘 수 없습니다. 부르는 줄만 보고는 고를 수 없기 때문입니다. 컴파일 오류입니다.
- 똑같이 잘 맞는 함수가 둘이면 고르지 못해 컴파일 오류가 납니다. `int`와 `double`만 받는데 `long`을 넘기면, 어느 쪽이든 형을 바꿔야 하므로 고를 수 없습니다.

## 빠진 인자를 채우는 기본 인자

자주 쓰는 값은 매개변수에 미리 적어 둘 수 있습니다.

```cpp
#include <iostream>

int strike(int power, int times = 2, int bonus = 0) {
    return power * times + bonus;
}

int main() {
    std::cout << strike(5) << ' ';
    std::cout << strike(5, 3) << ' ';
    std::cout << strike(5, 3, 4) << '\n';
    return 0;
}
```

`10 15 19`가 찍힙니다. `strike(5)`는 `strike(5, 2, 0)`과 같습니다.

- 기본값은 **오른쪽 끝부터** 빈틈없이 적습니다. `int strike(int power = 1, int times)`는 컴파일 오류입니다.
- 넘긴 인자는 왼쪽부터 채웁니다. `times`를 건너뛰고 `bonus`만 넘길 수는 없습니다. `strike(5, 4)`의 `4`는 언제나 `times`입니다. `bonus`를 바꾸려면 `times`도 적어야 합니다.
- 원형과 정의를 나누어 적을 때는 기본값을 **원형에만** 적습니다. 두 곳에 모두 적으면 컴파일 오류입니다.

## 둘이 겹칠 때

`int guard(int n)`과 `int guard(int n, int m = 1)`을 함께 두면, `guard(5)`에는 둘 다 꼭 맞습니다. 컴파일러가 고르지 못해 오류가 납니다. 같은 일에 인자만 더하고 싶으면 기본 인자를, 받는 형에 따라 하는 일이 달라지면 오버로딩을 쓰십시오.
