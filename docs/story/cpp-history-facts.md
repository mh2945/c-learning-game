# C++ 역사 사실 목록

제2권 C++ 비급서의 서막과 실제 역사 상자(`history`)가 쓰는 사실을 모은 문서입니다. 규칙은 [C의 목록](c-history-facts.md)과 같습니다. 출처 페이지를 직접 열어 확인한 사실만 적고, 한 줄에 하나씩 `id | 연도 | 사실 | 출처 | 확인일` 꼴로 적습니다.

| id | 연도 | 사실 | 출처 | 확인일 |
|---|---|---|---|---|
| f-cwc-1979 | 1979 | 1979년, 덴마크의 컴퓨터 과학자 비야네 스트롭스트룹이 C with Classes를 만들기 시작했습니다. C++의 전신이고, 그때 스트롭스트룹은 벨 연구소에서 일했습니다. | https://en.wikipedia.org/wiki/C%2B%2B | 2026-12-13 |
| f-cpp-name-1983 | 1983 | C++이라는 이름은 1983년에 릭 마시티가 내놓았습니다. 변수의 값을 하나 올리는 C의 ++ 연산자에서 왔습니다. | https://en.wikipedia.org/wiki/C%2B%2B | 2026-12-13 |
| f-cpp-1985 | 1985 | 1985년 10월, C++의 첫 상용 구현이 나왔습니다. 같은 때에 스트롭스트룹의 책 『The C++ Programming Language』 초판도 나왔습니다. | https://www.stroustrup.com/bs_faq.html | 2026-12-13 |
| f-namespace-1993 | 1993 | 1993년 7월, 뮌헨에서 열린 표준화 회의가 이름 공간을 C++에 넣기로 정했습니다. 그해 11월에는 표준 라이브러리의 이름도 이름 공간에 두기로 했습니다. | https://www.stroustrup.com/hopl-almost-final.pdf | 2026-12-13 |
| f-cpp98 | 1998 | 1998년, C++이 ISO/IEC 14882:1998이라는 번호로 처음 국제 표준이 되었습니다. 줄여서 C++98이라고 부릅니다. | https://en.wikipedia.org/wiki/C%2B%2B | 2026-12-13 |

## 원문

- **f-namespace-1993:** 스트롭스트룹의 논문 "Evolving a language in and for the real world: C++ 1991-2006"의 5.1.1절입니다. 원문은 "Namespaces were voted into C++ at the Munich meeting in July 1993"과 "At the San Jose meeting in November 1993, it was decided to use namespaces to control names in the standard C and C++ libraries"입니다. cppreference의 C++ 역사는 이름 공간을 1990년 책의 새 기능으로 적어 두었지만, 언어를 만든 사람의 글을 따릅니다.

## 확인하지 못해 쓰지 않은 것

2026-12-13에 위키백과의 C++, Cfront, Simula, 비야네 스트롭스트룹 문서와 cppreference의 C++ 역사, 스트롭스트룹의 FAQ를 열어 찾아보았습니다.

- **iostream을 처음 설계한 사람:** 연 페이지에는 나오지 않습니다. cppreference의 역사에는 1985년 Cfront 1.0의 라이브러리에 입출력 흐름이 있다고만 나옵니다.
- **박사 과정의 경험이나 BCPL이 계기였다는 것:** 널리 알려진 이야기지만 연 페이지에는 그렇게 적혀 있지 않습니다.
- **auto와 nullptr가 들어온 해:** 문법의 이름 옆에 (C++11)이라는 표시만 있고, 글로 적은 문장은 찾지 못했습니다.
- **스트롭스트룹의 FAQ:** 오래된 페이지라 "지금의 표준"에 관한 말은 쓰지 않습니다.

## 다음 장에 쓸 만한 것 (출처는 확인함)

- Simula 67은 객체, 클래스, 상속을 들여온 언어이고, 올레요한 달과 크리스텐 뉘고르가 노르웨이 계산 센터에서 만들었습니다(https://en.wikipedia.org/wiki/Simula). 4장 클래스에 어울립니다.
- Cfront는 C++을 C로 옮겨 주던 첫 컴파일러입니다(https://en.wikipedia.org/wiki/Cfront).
