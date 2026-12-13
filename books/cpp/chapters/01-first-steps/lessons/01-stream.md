# 흘려보내는 출력

C++은 C를 바탕으로 만든 언어입니다. 변수, `if`, `for`, 함수, 배열, 포인터는 C에서 쓰던 그대로 씁니다. 그래서 이 책은 C++에서 새로워지는 것부터 배웁니다. 첫째는 출력입니다.

```cpp
#include <iostream>

int main() {
    int floor = 3;
    double weight = 2.5;
    std::cout << floor << "층, " << weight << "근\n";
    return 0;
}
```

`3층, 2.5근`이 찍힙니다.

- `<iostream>`은 입출력을 담은 헤더입니다. C++이 새로 들인 표준 헤더의 이름에는 `.h`가 없습니다.
- `std::cout`은 화면으로 나가는 **흐름**입니다. `<<`는 오른쪽 값을 왼쪽 흐름에 흘려보냅니다. 이어 쓰면 왼쪽 것부터 차례로 나갑니다.
- `int main()`의 빈 괄호는 받는 값이 없다는 뜻입니다. C++에서는 `void`를 적지 않습니다.

## 형을 보고 찍는다

`printf`에서는 `%d`와 값의 형을 사람이 맞췄습니다. `std::cout`은 값의 형을 보고 찍는 법을 스스로 고릅니다.

```cpp
#include <iostream>

int main() {
    char mark = 'A';
    std::cout << 7 / 2 << ' ' << 7 / 2.0 << '\n';
    std::cout << mark << ' ' << mark + 1 << '\n';
    return 0;
}
```

`3 3.5`와 `A 66`이 찍힙니다. `mark`는 문자라서 글자로 나가고, `mark + 1`은 계산하면서 `int`가 되어 수로 나갑니다. 빈칸과 줄바꿈은 저절로 들어가지 않으므로 직접 흘려보냅니다.

## 괄호가 필요한 식

`<<`는 본래 비트를 미는 연산자입니다. 그래서 `+`나 `*`보다는 늦고, 비교나 논리 연산자보다는 **먼저** 묶입니다.

```cpp
#include <iostream>

int main() {
    int mine = 8;
    int his = 5;
    std::cout << mine + his << ' ';
    std::cout << (mine > his) << '\n';
    return 0;
}
```

`13 1`이 찍힙니다. `(mine > his)`에서 괄호를 빼면 컴파일 오류가 납니다. `&&`는 더 조심해야 합니다. `std::cout << mine && his;`는 오류 없이 `mine`만 찍습니다. **비교하거나 논리를 따진 값은 괄호로 감싸서 흘려보내십시오.**

## 흘러 들어오는 입력

`std::cin`은 입력이 들어오는 흐름이고, `>>`는 흐름에서 값을 꺼내 변수에 담습니다. 서식 지정자도 `&`도 쓰지 않습니다. 빈칸과 줄바꿈은 건너뜁니다.

```cpp
#include <iostream>

int main() {
    int blow;
    int sum = 0;
    while (std::cin >> blow) {
        sum += blow;
    }
    std::cout << sum << '\n';
    return 0;
}
```

`std::cin >> blow`를 조건에 쓰면 **읽기에 성공했는지**를 봅니다. 입력이 끝나거나 수가 아닌 글자를 만나면 거짓이 되어 멈춥니다. C에서 `scanf`의 반환값을 보던 것과 같은 버릇입니다.
