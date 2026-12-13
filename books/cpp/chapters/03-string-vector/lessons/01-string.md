# 제 길이를 아는 글

C에서 글은 `char` 배열이었습니다. 칸이 모자라지 않은지, 끝에 널 문자가 있는지 사람이 챙겼습니다. C++의 **문자열** `std::string`은 그 일을 스스로 합니다.

```cpp
#include <iostream>
#include <string>

int main() {
    std::string name = "neon";
    std::string blade = name;
    blade += " blade";
    blade[0] = 'N';
    std::cout << name << ", " << blade << '\n';
    std::cout << blade.size() << '\n';
    return 0;
}
```

`neon, Neon blade`와 `10`이 찍힙니다.

- `=`는 글을 통째로 **복사**합니다. `blade`를 바꾸어도 `name`은 그대로입니다.
- `+=`는 뒤에 이어 붙입니다. 자리가 모자라면 스스로 넓힙니다. 버퍼의 크기를 정할 필요가 없습니다.
- `.size()`는 길이입니다. 함수이므로 빈 괄호를 꼭 붙입니다. 비었는지는 `.empty()`로 묻습니다.
- 인덱스는 0부터 `size() - 1`까지입니다.

한글은 한 글자가 세 칸을 차지합니다. `std::string`의 `size()`는 글자 수가 아니라 **칸 수**(바이트)입니다.

## 견주기와 잇기

`strcmp` 없이 `==`로 내용을 견줍니다. `<`는 사전에서 앞서는지를 봅니다.

```cpp
#include <iostream>
#include <string>

int main() {
    std::string order = "open";
    if (order == "open") {
        std::cout << "문이 열립니다\n";
    }
    std::string tag = order + "-" + std::to_string(7);
    std::cout << tag << '\n';
    return 0;
}
```

`문이 열립니다`와 `open-7`이 찍힙니다. `+`는 이어 붙인 새 글을 만듭니다. 수는 `std::to_string`으로 글로 바꾸어 잇습니다. 바꾸지 않고 `tag += 7;`이라고 적으면 오류도 없이 번호가 7인 엉뚱한 글자 하나가 붙습니다.

`+`의 두 쪽 가운데 **하나는** `std::string`이어야 합니다. `"open" + "-"`는 C의 글자 배열끼리 더하는 것이라 컴파일 오류입니다.

## 낱말로 읽기, 한 줄로 읽기

`std::cin >> word`는 빈칸이나 줄바꿈 앞까지 **낱말 하나**를 읽습니다. 빈칸이 든 한 줄을 통째로 읽으려면 `std::getline`을 씁니다.

```cpp
#include <iostream>
#include <string>

int main() {
    std::string line;
    int count = 0;
    while (std::getline(std::cin, line)) {
        count++;
        std::cout << count << ": " << line << '\n';
    }
    return 0;
}
```

읽은 줄에 번호를 붙여 찍습니다. 줄 끝의 줄바꿈은 읽어서 버리므로 `line`에 남지 않습니다. 조건에 쓰면 읽기에 성공했는지를 봅니다.

둘을 **섞어 쓸 때** 조심하십시오. `std::cin >> n`은 수만 꺼내고 그 뒤의 줄바꿈을 남깁니다. 바로 다음의 `std::getline`은 그 줄바꿈 앞까지, 곧 **빈 줄**을 읽습니다. 수를 읽은 다음에는 `std::getline`을 한 번 불러 남은 줄을 버리고 시작하십시오.
