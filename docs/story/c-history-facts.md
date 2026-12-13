# C 역사 사실 목록

서막 두루마리의 장면과 실제 역사 상자(`history`)가 쓰는 C 역사 사실을 모은 문서입니다(설계 §6.3).

- 출처 페이지를 직접 열어 확인한 사실만 적습니다. 출처는 cppreference, 위키백과, 그리고 Bell Labs나 저자 본인이 펴낸 1차 자료입니다.
- 한 줄에 사실 하나를 `id | 연도 | 사실 | 출처 URL | 확인일` 꼴로 적습니다.
- 사실 칸의 글은 `history.fact`에 그대로 옮겨 쓸 수 있게 썼습니다. 합니다체이고, 비유를 쓰지 않으며, 숫자나 이름 바로 뒤에 받침에 따라 바뀌는 조사를 붙이지 않았습니다.
- `history.source` 칸에는 같은 줄의 출처 주소를 그대로 씁니다.
- 표 안의 `\|` 표기는 세로 막대(`|`) 하나입니다. 표의 칸 구분과 겹치지 않게 이스케이프했습니다. `history.fact` 칸에 옮길 때는 `\` 문자를 뺍니다.
- 같은 사실을 여러 장에서 써도 됩니다. 장별로 쓸 수 있는 사실은 문서 끝에 모았습니다.

## 출처

| 출처 | URL | 메모 |
|---|---|---|
| cppreference, C 역사 | https://en.cppreference.com/w/c/language/history | 연도별 연표입니다. 인물 이름은 거의 없습니다. |
| 위키백과, C (영어판) | https://en.wikipedia.org/wiki/C_(programming_language) | History 절의 Early developments, K&R C, C99, C11, C17, C23 부분을 봤습니다. |
| 위키백과, ANSI C (영어판) | https://en.wikipedia.org/wiki/ANSI_C | 표준의 연도와 번호를 봤습니다. |
| 위키백과, "Hello, World!" program (영어판) | https://en.wikipedia.org/wiki/%22Hello,_World!%22_program | History 절을 봤습니다. |
| 위키백과, B (영어판) | https://en.wikipedia.org/wiki/B_(programming_language) | 목록에는 쓰지 않았습니다. 아래 "뺀 사실" 절을 보십시오. |
| cppreference, printf | https://en.cppreference.com/w/c/io/fprintf | snprintf 함수가 들어온 판과 설명을 봤습니다. |
| 데니스 리치, 「The Development of the C Language」 | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 저자가 공개한 전자 사본입니다(1993년 HOPL-II 발표). `https://www.bell-labs.com/usr/dmr/www/chist.html` 주소는 이 주소로 넘어갑니다. 일부 자동 수집 도구에는 403 오류를 돌려주지만, 브라우저와 curl로는 대개 열립니다(2026-12-11에 curl로 다시 열었습니다). 막히면 웨이백 머신의 사본을 봅니다. 사본 주소는 https://web.archive.org/web/20151231162516/http://www.bell-labs.com/usr/dmr/www/chist.html 입니다. 이 목록이 인용한 대목은 사본에도 똑같이 있습니다. |
| 위키백과, C dynamic memory allocation (영어판) | https://en.wikipedia.org/wiki/C_dynamic_memory_allocation | Rationale 절을 봤습니다. |
| 위키백과, qsort (영어판) | https://en.wikipedia.org/wiki/Qsort | History 절을 봤습니다. |
| 위키백과, Quicksort (영어판) | https://en.wikipedia.org/wiki/Quicksort | History 절을 봤습니다. |
| 위키백과, Linked list (영어판) | https://en.wikipedia.org/wiki/Linked_list | History 절을 봤습니다. |
| 위키백과, Version 7 Unix (영어판) | https://en.wikipedia.org/wiki/Version_7_Unix | 첫 배포 연도만 봤습니다. |
| 위키백과, C preprocessor (영어판) | https://en.wikipedia.org/wiki/C_preprocessor | History 절을 봤습니다. |
| 위키백과, Make (영어판) | https://en.wikipedia.org/wiki/Make_(software) | Origin 절을 봤습니다. |
| 위키백과, History of Unix (영어판) | https://en.wikipedia.org/wiki/History_of_Unix | 1970년대 부분을 봤습니다. |
| 위키백과, C file input/output (영어판) | https://en.wikipedia.org/wiki/C_file_input/output | 첫 문단을 봤습니다. |

## 1장 — C의 세계로

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-b-1969 | 1969 | 1969년, 유닉스의 시스템 프로그래밍 언어로 PDP-7 어셈블리어를 대신할 B 언어가 나왔습니다. BCPL 언어를 바탕으로 만든 언어입니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-b-thompson | 1969 | B 언어를 만든 사람은 켄 톰슨입니다. 당시 새로 나온 시스템 프로그래밍 언어인 BCPL 언어를 줄여서 만들었습니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-c-1972 | 1972 | 1972년, 벨 연구소에서 데니스 리치의 새 언어가 C 언어라는 이름을 얻었습니다. B 언어의 뒤를 잇는 언어입니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-c-letter | 1972 | 새 언어의 이름은 B 언어처럼 글자 한 자를 따랐습니다. 알파벳의 다음 글자를 뜻하는지, BCPL의 다음 글자를 뜻하는지는 데니스 리치 본인도 답을 열어 두었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-hello-1972 | 1972 | 알려진 가장 오래된 hello, world 프로그램은 1972년 브라이언 커니핸의 입문서 「A Tutorial Introduction to the Language B」에 실렸습니다. | https://en.wikipedia.org/wiki/%22Hello,_World!%22_program | 2026-12-11
f-hello-1978 | 1978 | 1978년 책 『The C Programming Language』의 hello, world 예제는 브라이언 커니핸의 1974년 벨 연구소 내부 메모에서 이어졌습니다. 이 예제는 hello, world 문구가 시험용 출력으로 널리 쓰이는 데 영향을 주었습니다. | https://en.wikipedia.org/wiki/%22Hello,_World!%22_program | 2026-12-11

- f-b-1969: cppreference 연표의 1969년 항목 원문은 "B created, based on BCPL, to replace PDP-7 assembler as the system programming language for Unix"입니다. 만든 사람은 적혀 있지 않아서 f-b-thompson 줄에 따로 적었습니다.
- f-b-thompson: 위키백과 C 문서의 원문은 "Thompson ... created a cut-down version of the recently developed systems programming language called BCPL. He called the result B"입니다. 연도는 f-b-1969 줄을 따릅니다. 리치의 논문에서도 B 언어는 켄 톰슨의 언어입니다("he created instead a language of his own, which he called B").
- f-c-1972: 위키백과 C 문서의 "created in 1972 by Dennis Ritchie", "developed as a successor to the B programming language at Bell Labs by Ritchie between 1972 and 1973", "the language was renamed C" 세 대목을 묶었습니다. cppreference 연표의 1972년 항목에도 "Language renamed to C"가 있습니다.
- f-c-letter: 리치의 논문 "Embryonic C" 절 끝의 문장입니다. 연도는 f-c-1972 줄을 따릅니다.
- f-hello-1972: 위키백과 원문의 표현은 "the first known version of the program"입니다. 최초라고 단정하지 않으므로, 장면에서도 "알려진 것 가운데 가장 오래된" 정도로만 씁니다.
- f-hello-1978: 위키백과 원문은 "The book's example was inherited from a 1974 Bell Laboratories internal memorandum by Brian Kernighan, *Programming in C: A Tutorial*", 그리고 시험용 문구로 쓰이게 된 일이 "influenced by an example program in the 1978 book"이라는 대목입니다. 메모의 제목은 「Programming in C: A Tutorial」입니다.

## 2장 — 변수

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-b-typeless | 1969 | B 언어는 BCPL 언어처럼 자료형이 없는 언어였습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-b-word | 1969 | BCPL 언어와 B 언어에는 자료형이 사실상 하나뿐이었습니다. 정해진 길이의 비트 묶음인 '워드'(또는 '셀')입니다. 셀에 든 값의 뜻은 그 값에 쓰는 연산이 정했습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-nb-1971 | 1971 | 1971년, B 언어를 PDP-11에 옮기면서 NB(New B) 언어가 나왔습니다. NB 언어에는 int, char, 배열, 포인터라는 자료형이 있었습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-why-types | 1971 | B 언어에서 문자를 다루는 방식은 바이트 단위로 주소를 매기는 PDP-11 기계에서 어색했습니다. 또 PDP-11의 워드는 16비트라서 부동소수점 수를 담기에 작았습니다. 그래서 문자와 바이트 주소를 다루고 곧 나올 부동소수점 하드웨어에 대비하려면 자료형 체계가 필요해 보였습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-nb-char | 1971 | 1971년, 데니스 리치의 B 언어 개선 작업이 시작되었습니다. 더 강력한 PDP-11의 기능을 쓰려는 것이었고, 중요한 추가 사항은 문자 자료형이었습니다. 이 언어의 이름은 NB(New B)입니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-types-1972 | 1972 | 1972년까지 NB 언어에 더 풍부한 자료형이 더해졌습니다. int 배열과 char 배열에 포인터 등이 더해졌습니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-types-1973 | 1973 | 1973년부터 1980년 사이에 C 언어의 자료형에 unsigned, long, union, 열거형이 더해졌습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11

- f-b-typeless, f-b-word: 연도는 B 언어가 나온 해(f-b-1969 줄)입니다. cppreference 연표의 원문은 "remained a typeless language like BCPL", 리치의 논문 원문은 "Both languages are typeless, or rather have a single data type, the 'word,' or 'cell'"입니다.
- f-why-types: 리치의 논문 "The Problems of B" 절입니다. 원문은 문자 처리가 "clumsy"했고 "awkward, even silly, on a byte-oriented machine"이었다는 대목, BCPL 언어의 부동소수점 연산은 워드 하나가 부동소수점 수를 담을 만큼 커서 가능했지만 "this was not true on the 16-bit PDP-11"이라는 대목, 그리고 "it seemed that a typing scheme was necessary to cope with characters and byte addressing, and to prepare for the coming floating-point hardware"입니다. 연도는 이 절 바로 뒤의 "In 1971 I began to extend the B language by adding a character type"(f-nb-char 줄)을 따랐습니다.
- f-types-1973: cppreference 연표에서는 같은 자료형들이 1973년 항목 한곳에 있습니다. 이 목록은 기간을 밝힌 리치의 논문("During 1973-1980") 쪽을 따랐습니다.

## 3장 — 연산자

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-b-ops-1969 | 1969 | B 언어에서 증가 연산자(++), 감소 연산자(--), 복합 대입 연산자가 생겼습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-incdec-thompson | 1969 | ++ 연산자, -- 연산자를 만든 사람은 켄 톰슨입니다. B 언어의 맨 처음 판에는 없었고 개발 도중에 생겼습니다. PDP-11의 자동 증가·감소 주소 지정 방식을 쓰려고 만들었다는 말은 사실이 아닙니다. B 언어가 나왔을 때는 PDP-11 기계가 아직 없었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-assign-1976 | 1976 | B 언어와 초기 C 언어에서는 복합 대입 연산자를 =+ 꼴로 썼습니다. 이 꼴은 1976년에 지금의 += 꼴로 고쳐졌습니다. 처음의 =+ 꼴은 B 언어의 어휘 분석기에서 다루기 쉬워서 생긴 것이었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-assign-why | 1976 | =op 꼴을 op= 꼴로 바꾼 것은 모호함을 없애기 위해서였습니다. 옛 꼴에서 i=-10 식은 i =- 10, 곧 i의 값을 10만큼 줄이는 식으로 읽혔습니다. i에 -10 값을 넣으려던 뜻과 달랐습니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-thompson-1972 | 1972 | 1972년, 구조체가 생기기 전의 이른 C 언어로 시스템을 짜 보려는 켄 톰슨의 짧은 시도가 있었지만 곧 그만두었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-kernel-1973 | 1973 | 1973년 초에 지금 C 언어의 핵심이 갖춰졌고, 그해 여름 PDP-11용 유닉스 커널이 C 언어로 다시 쓰였습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-v4-1973 | 1973 | 1973년 11월에 나온 Version 4 유닉스에서는 유닉스 커널이 C 언어로 폭넓게 다시 구현되었습니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11

- f-b-ops-1969: cppreference 연표에서는 이 연산자들이 1969년 B 항목에 있습니다. 리치의 논문에 따르면 ++ 연산자, -- 연산자는 B 언어의 맨 처음 판에는 없었으므로(f-incdec-thompson 줄), 장면에서 "1969년에 바로 생겼다"고 쓰지 않습니다.
- f-assign-1976: 리치의 논문 원문은 "In B and early C, the operator was spelled =+ instead of +=; this mistake, repaired in 1976, was induced by a seductively easy way of handling the first form in B's lexical analyzer."입니다.
- f-assign-why: 위키백과 C 문서의 K&R C 절에서는 이 변화가 K&R C의 새 기능 목록에 있고, 까닭으로 i=-10 식의 모호함을 듭니다. 고친 해는 1차 자료인 리치의 논문(f-assign-1976 줄)을 따랐습니다.
- f-kernel-1973, f-v4-1973: 리치의 논문 원문은 "rewrite the Unix kernel for the PDP-11 in C during the summer of that year", 위키백과 원문은 "At Version 4 Unix, released in November 1973, the Unix kernel was extensively re-implemented in C"입니다. cppreference 연표의 1973년 항목에도 "Unix re-written in C"가 있습니다.

## 4장 — 입력

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-portable-io-1972 | 1972 | 1972년, C 언어에 구조체(struct), && 연산자, \|\| 연산자, 전처리기, 이식 가능한 입출력이 더해졌습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-lesk-io | 1973 | 나중에 C 언어의 표준 입출력 루틴으로 다시 만들어진 것은 마이크 레스크(M. E. Lesk)의 이식 가능한 입출력 패키지입니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-kr-1978 | 1978 | 1978년, 브라이언 커니핸, 데니스 리치 두 사람의 책 『The C Programming Language』 초판이 나왔습니다. 이 책은 오랫동안 C 언어의 사실상 표준이었습니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-kr-stdio | 1978 | K&R C의 새 기능 가운데 하나가 표준 입출력 라이브러리입니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-kr-roles | 1978 | 『The C Programming Language』의 설명 글은 거의 모두 브라이언 커니핸의 몫이었고, 참조 설명서 부록과 유닉스 시스템 연동 장은 데니스 리치의 몫이었습니다. 이 책은 10년 넘게 뒤에 정식 표준이 나올 때까지 언어의 기준 문서였습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11

- f-lesk-io: 리치의 논문 "Portability" 절 원문은 "Lesk wrote a 'portable I/O package' [Lesk 72] that was later reworked to become the C 'standard I/O' routines"입니다. 본문의 인용 표기는 [Lesk 72]이지만 참고문헌 목록에는 "[Lesk 73] M. E. Lesk, 'A Portable I/O Package,' AT&T Bell Laboratories internal memorandum ca. 1973"이 있습니다. 연도는 참고문헌을 따라 1973년으로 두었습니다. 장면이나 사실 글에 연도를 쓸 때는 "1973년 무렵" 꼴로 씁니다.
- f-kr-stdio: 위키백과 C 문서의 K&R C 절 "K&R introduced several language features: Standard I/O library, ..."입니다.

## 5장 — 조건문

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-andor-snyder | 1972 | && 연산자와 \|\| 연산자는 앨런 스나이더의 제안으로 생겼습니다. 그전의 BCPL 언어와 B 언어에서는 & 연산자와 \| 연산자가 if 문 같은 조건 자리에서는 단락 평가를 하고, 다른 자리에서는 비트 연산을 했습니다. 그래서 설명하기도 쓰기도 어려웠습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-std-need-1982 | 1982 | 1982년에는 이미 C 언어에 정식 표준이 필요하다는 것이 분명했습니다. 표준에 가장 가까웠던 K&R 초판은 더는 실제로 쓰이는 언어를 그대로 설명하지 못했고, void 자료형과 enum 자료형도 언급하지 않았습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-11
f-x3j11-1983 | 1983 | 1983년, 미국 국가 표준 협회(ANSI)에서 C 언어의 표준 명세를 만들 X3J11 위원회를 꾸렸습니다. | https://en.wikipedia.org/wiki/ANSI_C | 2026-12-11
f-c89-1989 | 1989 | 1989년, C 언어의 ANSI 표준이 완성되어 ANSI X3.159-1989 「Programming Language C」 표준으로 비준되었습니다. 흔히 부르는 이름은 ANSI C, C89입니다. | https://en.wikipedia.org/wiki/ANSI_C | 2026-12-11
f-c90-1990 | 1990 | 1990년, 같은 표준이 서식만 바뀐 채 ISO/IEC 9899:1990 표준으로 비준되었습니다. 그래서 C89, C90 두 이름은 사실상 같은 언어를 가리킵니다. | https://en.wikipedia.org/wiki/ANSI_C | 2026-12-11

- f-andor-snyder: 리치의 논문 "Neonatal C" 절입니다. 논문에 따르면 이 변화는 언어가 C 언어라는 이름을 얻은 뒤의 일입니다("Rapid changes continued after the language had been named"). 논문은 이 변화의 연도를 밝히지 않습니다. `year`의 1972년은 cppreference 연표의 1972년 항목에 && 연산자와 \|\| 연산자가 적혀 있어서(f-portable-io-1972 줄) 그 해를 따른 것입니다.
- f-std-need-1982: 리치의 논문 "Standardization" 절 첫머리입니다. 원문은 "By 1982 it was clear that C needed formal standardization. The best approximation to a standard, the first edition of K&R, no longer described the language in actual use; in particular, it mentioned neither the void or enum types."입니다. 연도는 원문에 있습니다. 같은 절의 "ANSI established the X3J11 committee ... in the summer of 1983" 대목은 f-x3j11-1983 줄과 맞습니다. 웨이백 머신의 사본에도 같은 대목이 있습니다.
- f-portable-io-1972 줄도 && 연산자와 \|\| 연산자를 다루므로 5장에서 쓸 수 있습니다.

## 6장 — 반복문

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-c99-for | 1999 | 1999년에 나온 C99(ISO/IEC 9899:1999)에서 for 문의 첫 절에 선언을 쓸 수 있게 되었습니다. 코드 사이에 선언을 섞어 쓰는 것과 함께 C++ 언어에서 가져온 기능입니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-c99-more | 1999 | C99에서 // 기호로 시작하는 한 줄 주석, long long 자료형, bool 자료형도 들어왔습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-c11-2011 | 2011 | 2011년 12월 8일, ISO/IEC 9899:2011 표준, 곧 C11 표준이 공식 발행되었습니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11
f-c17-2018 | 2018 | 2018년, ISO/IEC 9899:2018 표준, 곧 C17 표준이 나왔습니다. 결함 보고 54건을 고친 판입니다. | https://en.cppreference.com/w/c/language/history | 2026-12-11
f-c23-2024 | 2024 | 2024년 10월, ISO/IEC 9899:2024 표준, 곧 C23 표준이 발행되었습니다. 지금 C 언어의 최신 표준입니다. | https://en.wikipedia.org/wiki/C_(programming_language) | 2026-12-11

- f-c99-for, f-c99-more: cppreference 연표의 1999년 항목에서 새 기능 목록에는 "bool, long long"이, C++ 언어에서 가져온 기능 목록에는 "mix declarations and code, declarations in the init-clause of the for loop, // comments"가 있습니다.
- f-c17-2018: 위키백과 C 문서에도 C17 표준이 새 언어 기능 없이 기술적 수정만 담았다는 설명이 있습니다.
- f-c23-2024: cppreference 연표에서는 C23 표준이 2023년 항목에 있고, 번호는 ISO/IEC 9899:2024입니다. 발행 연월은 위키백과("published in October 2024 as ISO/IEC 9899:2024")를 따랐습니다.

## 7장 — 갈래와 형 변환

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-switch-break | 1969 | B 언어와 C 언어에서 switch 문을 빠져나올 때도 반복문처럼 break 키워드를 쓰게 된 것은 일부러 바꾼 결과가 아니었습니다. 1960년대에 배운 BCPL에는 switchon 문을 빠져나오는 endcase 키워드가 아직 없었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-unsigned-why | 1977 | 부호 없는 자료형은 부호 없는 계산을 포인터 다루기와 섞지 않고 할 수 있게 하려고 더해졌습니다. 1977년 무렵의 언어 변화는 대부분 이식성과 자료형 안전을 위한 것이었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-cast-algol | 1977 | 1977년 무렵, 자료형 변환을 분명하게 적는 표기가 생겼습니다. 이 표기의 이름인 캐스트는 Algol 68 언어에서 따왔습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-promotion-1989 | 1989 | X3J11 위원회의 C 표준은 const, volatile 한정자를 들였고, 자료형 승격 규칙도 조금 바꿨습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12

- f-switch-break: 리치의 논문 "Origins: the languages" 절입니다. 원문은 "the endcase that escapes from a BCPL switchon statement was not present in the language when we learned it in the 1960s, and so the overloading of the break keyword to escape from the B and C switch statement owes to divergent evolution rather than conscious change"입니다. 연도는 B 언어가 나온 해를 따랐습니다.
- f-unsigned-why, f-cast-algol: 같은 논문의 "Portability" 절입니다. 원문에 "The language changes during this period, especially around 1977, were largely focused on considerations of portability and type safety"가 있고, 이어지는 문단에서 부호 없는 형과 캐스트를 설명합니다. 캐스트가 생긴 해를 못박은 문장은 없으므로 글에 쓸 때는 "1977년 무렵"이라고 씁니다.
- f-types-1973 줄(2장)도 unsigned, long 자료형을 다루므로 7장에서 쓸 수 있습니다. f-c99-more 줄(6장)은 long long 자료형을 다룹니다.

## 8장 — 배열

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-b-array | 1969 | B 언어에서 auto V[10] 선언은 V라는 셀 하나와 이어진 셀 10개를 따로 마련하고, 그 첫 셀의 번호를 V 셀에 넣었습니다. V[i] 식은 V 셀의 값에 i를 더한 자리를 가리켰습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-cpp-1972 | 1972 | 1972년에서 1973년 사이에 전처리기가 생겼습니다. 앨런 스나이더의 권유가 있었고, BCPL과 PL/I 언어의 파일 끼워 넣기가 쓸모 있다는 점도 까닭이었습니다. 첫 판에는 #include와 매개변수 없는 #define뿐이었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-cpp-optional | 1973 | 처음 몇 해 동안 전처리기는 언어에 딸린 선택 사항이었습니다. 원본 프로그램의 맨 앞에 특별한 표시가 있을 때만 불렸습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12

- f-b-array: 같은 논문의 "Origins: the languages" 절입니다. 원문은 "a cell named V is allocated, then another group of 10 contiguous cells is set aside, and the memory index of the first of these is placed into V"입니다. 연도는 B 언어가 나온 해를 따랐습니다. C의 배열은 이 방식과 다르므로(11장), 장면에서 "C도 그렇다"고 쓰지 않습니다.
- f-cpp-1972: 원문은 "Many other changes occurred around 1972-3, but the most important was the introduction of the preprocessor, partly at the urging of Alan Snyder"입니다. cppreference 연표의 1972년 항목에도 전처리기가 있습니다(f-portable-io-1972 줄).
- f-cpp-optional: 원문은 "for some years, it was not even invoked unless the source program contained a special signal at its beginning"입니다. 해는 전처리기가 생긴 무렵입니다.

## 9장 — 함수

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-proto-1989 | 1989 | X3J11 위원회가 언어 자체에 넣은 정말 중요한 변화는 하나였습니다. 함수의 형에 매개변수의 자료형을 넣은 것이고, 그 문법은 C++ 언어에서 빌려 왔습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-old-decl | 1978 | 1989년 표준이 나오기 전에는 함수를 double sin(); 꼴로 선언했습니다. 이 선언은 돌려주는 값의 자료형만 알려 주고, 어떤 인자를 받는지는 알려 주지 않았습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-c99-implicit | 1999 | C99에서 선언하지 않은 함수를 부를 수 있게 해 주던 규칙과, 자료형을 적지 않으면 int로 보던 규칙이 사라졌습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-12

- f-proto-1989: 원문은 "X3J11 introduced only one genuinely important change to the language itself: it incorporated the types of formal arguments in the type signature of a function, using syntax borrowed from C++"입니다. 연도는 표준이 완성된 해(f-c89-1989 줄)입니다.
- f-old-decl: 같은 문단의 "In the old style, external functions were declared like this: double sin();"입니다. 연도는 그 꼴을 설명한 K&R 초판의 해를 따랐습니다.
- f-c99-implicit: cppreference 연표의 1999년 항목 끝에 있는 "removed implicit functions and implicit int"입니다.

## 10장 — 포인터

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-ptr-index | 1969 | BCPL 언어와 B 언어의 포인터는 메모리 배열의 번호를 나타내는 정수였습니다. 그래서 p가 어느 칸의 주소이면 p+1은 다음 칸의 주소였습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-ptr-star | 1969 | 포인터가 가리키는 칸의 내용을 나타낼 때 B 언어는 * 연산자를 썼습니다. BCPL 언어는 같은 일에 처음에는 rv를, 나중에는 ! 기호를 썼습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-ptr-word | 1971 | 포인터를 워드의 번호로 나타내던 B 언어의 규칙은 PDP-11 컴퓨터에서 부담이 되었습니다. 포인터를 쓸 때마다 하드웨어가 받는 바이트 주소로 바꾸는 계산이 실행 중에 필요했습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-ptr-int | 1977 | 1977년의 컴파일러는 물론이고 그 뒤의 컴파일러도 오랫동안, 정수와 포인터를 서로 대입하는 코드에 아무 말도 하지 않았습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12

- f-ptr-index: 리치의 논문 "Origins: the languages" 절입니다. 원문은 "Because pointers in BCPL and B are merely integer indices in the memory array, arithmetic on them is meaningful: if p is the address of a cell, then p+1 is the address of the next cell"입니다. 연도는 B 언어가 나온 해를 따랐습니다.
- f-ptr-star: 같은 절의 "BCPL supplies an operator for this purpose. In the original language it was spelled rv, and later !, while B uses the unary *"입니다.
- f-ptr-word: 같은 논문의 "The Problems of B" 절입니다. 원문은 "Each pointer reference generated a run-time scale conversion from the pointer to the byte address expected by the hardware"입니다. 연도는 이 문제 때문에 NB를 만들기 시작한 해(f-nb-1971 줄)입니다.
- f-ptr-int: 같은 논문의 "Critique" 절입니다. 원문은 "Compilers in 1977, and even well after, did not complain about usages such as assigning between integers and pointers"입니다.

## 11장 — 포인터와 배열

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-byte-address | 1971 | 1971년 무렵의 NB 언어에서 포인터에 담는 값은 바이트로 센 기계 주소가 되었습니다. 포인터에 수를 더할 때는 가리키는 것의 크기를 그 수에 곱하게 되었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-array-decay | 1971 | 구조체 안에 배열을 넣으면 첫 칸의 주소를 적어 둘 마땅한 자리가 없었습니다. 데니스 리치는 포인터를 저장해 두는 대신, 배열의 이름이 식에 나올 때 만들기로 했습니다. 그는 이것을 자료형 없는 BCPL 언어에서 자료형 있는 C 언어로 이어지는 흐름의 결정적인 도약이라고 불렀습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-empty-brackets | 1978 | 매개변수를 int a[]; 꼴로 적는 표기는 NB 언어에서 포인터를 선언하던 방식이 남은 것입니다. 이 자리에서만은 a가 배열이 아니라 포인터입니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-const-1989 | 1989 | 1989년의 C89 표준은 const 한정자를 C++ 언어에서 가져왔습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-12

- f-byte-address: 같은 논문의 "Embryonic C" 절입니다. 원문은 "Values stored in the cells bound to array and pointer names were the machine addresses, measured in bytes"와 "to compute iarray[i] or ipointer+i implied scaling the addend i by the size of the object referred to"입니다.
- f-array-decay: 같은 절의 "The solution constituted the crucial jump in the evolutionary chain between typeless BCPL and typed C"입니다. 연도를 못박은 문장은 없습니다. cppreference 연표가 배열에서 포인터로의 변환을 1971년 항목에 적었으므로 그 해를 따랐습니다. 장면에서는 연도를 말하지 않습니다.
- f-empty-brackets: 같은 논문의 "Critique" 절입니다. 원문은 "the empty square brackets in the function declaration int f(a) int a[]; { ... } are a living fossil, a remnant of NB's way of declaring a pointer"입니다. 연도는 그 꼴을 설명한 K&R 초판의 해를 따랐습니다.
- f-const-1989: cppreference 연표의 1989년 항목에 있는 "From C++: const, function prototypes"입니다.

## 12장 — 문자열

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-b-string | 1969 | B 언어의 문자열은 글자 수를 적지 않고, *e라고 쓰는 특별한 글자로 끝을 나타냈습니다. 앞선 BCPL 언어는 문자열의 첫 바이트에 글자 수를 적었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-terminator-why | 1969 | 글자 수 대신 끝 표시를 쓴 까닭은 두 가지였습니다. 8비트나 9비트 칸에 글자 수를 적으면 문자열의 길이가 제한되었고, 글자 수를 맞춰 두는 것보다 끝 표시를 쓰는 편이 편리했습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-string-array | 1993 | 1993년에 발표한 논문에서 데니스 리치는 C 언어가 문자열을 끝 표시가 붙은 글자의 배열로 다룬다고 설명했습니다. 문자열을 따로 자료형으로 둔 언어보다 설명하고 번역하기가 간단하다고 했습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12

- f-b-string, f-terminator-why: 같은 논문의 "Origins: the languages" 절입니다. 원문은 "In BCPL, the first packed byte contains the number of characters in the string; in B, there is no count and strings are terminated by a special character, which B spelled `*e'"와 "This change was made partially to avoid the limitation on the length of a string caused by holding the count in an 8- or 9-bit slot, and partly because maintaining the count seemed, in our experience, less convenient than using a terminator"입니다.
- f-string-array: 같은 논문의 "Critique" 절입니다. 원문은 "C treats strings as arrays of characters conventionally terminated by a marker"와 "the language is simpler to describe and to translate than one incorporating the string as a unique data type"입니다. 연도는 논문을 발표한 해입니다.

## 13장 — 문자열 함수

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-string-cost | 1993 | 1993년에 발표한 논문에서 데니스 리치는 C 언어 문자열의 비용도 적었습니다. 라이브러리 함수가 때때로 문자열의 끝을 찾아야 하고, 문자열을 담을 메모리를 관리하는 부담이 쓰는 사람에게 더 무겁게 놓입니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-12
f-snprintf-1999 | 1999 | 버퍼의 크기를 함께 받는 snprintf 함수는 C99에서 표준에 들어왔습니다. 크기보다 하나 적은 글자까지만 쓰고 널 문자로 끝맺습니다. | https://en.cppreference.com/w/c/io/fprintf | 2026-12-12
f-gets-2007 | 2007 | 배열의 크기를 확인하지 않고 한 줄을 읽는 gets 함수는 2007년에 나온 C99의 셋째 정정에서 쓰지 말 것으로 표시되었습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-12
f-gets-2011 | 2011 | 2011년의 C11 표준은 gets 함수를 표준 라이브러리에서 뺐습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-12

- f-string-cost: f-string-array 줄에 이어지는 문단입니다. 원문은 "a library routine must occasionally search for the end of a string"과 "the burden of storage management for strings falls more heavily on the user"입니다.
- f-snprintf-1999: cppreference의 printf 문서가 snprintf를 "(since C99)"로 적고, "At most bufsz - 1 characters are written"이라고 설명합니다.
- f-gets-2007, f-gets-2011: cppreference 연표의 2007년 항목(Technical corrigendum 3)에 있는 "deprecated gets"와 2011년 항목에 있는 "removed gets"입니다.

## 14장 — 변수의 수명과 재귀

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-no-nested | 1969 | BCPL 언어에서는 프로시저 안에 프로시저를 둘 수 있었지만, 바깥 프로시저의 정적이 아닌 객체는 쓸 수 없었습니다. B와 C 언어는 프로시저를 겹쳐 두는 것 자체를 허용하지 않습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-two-durations | 1993 | 1993년에 발표한 논문에서 데니스 리치는 C 언어 자체가 주는 저장 기간이 두 가지라고 적었습니다. 프로시저가 실행되는 동안 있는 자동 객체와, 프로그램이 실행되는 내내 있는 정적 객체입니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-off-stack | 1993 | 같은 논문에 따르면 스택 바깥에서 그때그때 빌리는 저장 공간은 라이브러리 함수로만 얻을 수 있고, 관리하는 부담은 프로그래머에게 있습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13

- f-two-durations, f-off-stack: 리치의 논문 "Critique" 절입니다. 원문은 "C itself provides two durations of storage: `automatic' objects that exist while control resides in or below a procedure, and `static,' existing throughout execution of a program"과 "Off-stack, dynamically-allocated storage is provided only by a library routine and the burden of managing it is placed on the programmer"입니다. 연도는 논문을 발표한 해입니다.
- f-no-nested: 같은 논문의 "Origins: the languages" 절입니다. 원문은 "Procedures can be nested in BCPL, but may not refer to non-static objects defined in containing procedures. B and C avoid this restriction by imposing a more severe one: no nested procedures at all"입니다. 연도는 B 언어가 나온 해를 따랐습니다.

## 15장 — 구조체

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-struct-dir | 1972 | 데니스 리치는 구조체의 예로 초기 유닉스의 디렉터리 항목을 들었습니다. int 형의 번호와 14칸짜리 char 배열을 묶은 모양입니다. 구조체가 디렉터리에서 읽은 비트의 모양까지 나타내기를 바랐습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-struct-before | 1972 | 1972년, 구조체가 생기기 전의 이른 C 언어로 시스템을 짜 보려는 켄 톰슨의 짧은 시도가 있었지만 곧 그만두었습니다. 유닉스 커널은 1973년 여름에 C 언어로 다시 쓰였습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-struct-assign | 1978 | 구조체를 통째로 대입하고, 함수에 건네고, 함수에서 돌려받는 일은 1978년에 The C Programming Language 초판이 나온 뒤에야 C 언어에 들어왔습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-arrow-loose | 1978 | 초기의 C 언어에서는 포인터가 어떤 구조체를 가리키는지 거의 따지지 않고 화살표로 멤버를 쓸 수 있었습니다. 멤버의 이름이 제 구조체에 단단히 묶인 것은 초판이 나온 뒤의 일입니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-designated-1999 | 1999 | 멤버의 이름을 적어 초기화하는 지정 초기화는 1999년의 C99 표준에 들어왔습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-13

- f-struct-dir: 같은 논문의 "Embryonic C" 절입니다. 원문은 "the directory entries of early Unix systems might be described in C as struct { int inumber; char name[14]; };"와 "I wanted the structure not merely to characterize an abstract object but also to describe a collection of bits that might be read from a directory"입니다. 연도는 cppreference 연표가 struct를 적은 1972년 항목을 따랐습니다. 장면에서는 연도를 말하지 않습니다.
- f-struct-before: f-thompson-1972, f-kernel-1973 줄(3장)을 하나로 모은 것입니다.
- f-struct-assign, f-arrow-loose: 같은 논문의 "Standardization" 절과 "Portability" 절입니다. 원문은 "only after it was published did the language support assigning them, passing them to and from functions, and associating the names of members firmly with the structure or union containing them"과 "permitted programmers to write pointer->member almost without regard to the type of pointer"입니다. 연도는 초판이 나온 해입니다.
- f-designated-1999: cppreference 연표의 1999년 항목에 있는 "designated initializers"입니다.

## 16장 — 열거형과 공용체

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-union-1973 | 1973 | 1973년부터 1980년 사이에 C 언어의 자료형에 공용체와 열거형이 더해졌습니다. unsigned, long 자료형도 같은 때에 들어왔습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-algol-union | 1973 | Algol 68 언어의 공용체 개념은 C 언어에 나중에 영향을 주었습니다. 형을 조합하는 방식도 Algol 68에서 많은 것을 빌려 왔습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-kr-no-enum | 1978 | 1978년에 나온 The C Programming Language 초판은 void와 enum 자료형을 다루지 않았습니다. 1982년에는 책이 실제로 쓰이는 C 언어와 달라져 있었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-enum-1989 | 1989 | 1989년의 C89 표준에 열거형이 들어갔습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-13
f-anon-2011 | 2011 | 이름 없는 구조체와 공용체를 멤버로 두고, 그 안의 멤버를 바로 쓰는 방법은 2011년의 C11 표준에 들어왔습니다. | https://en.cppreference.com/w/c/language/history | 2026-12-13

- f-union-1973: 2장의 f-types-1973 줄을 공용체와 열거형 쪽에서 다시 적은 것입니다. 원문은 "During 1973-1980, the language grew a bit: the type structure gained unsigned, long, union, and enumeration types"입니다.
- f-algol-union: 같은 논문의 "Embryonic C" 절입니다. 원문은 "The scheme of type composition adopted by C owes considerable debt to Algol 68"과 "Algol 68's concept of unions and casts also had an influence that appeared later"입니다. 영향을 준 해를 못박은 문장은 없어, union이 들어오기 시작한 해를 따랐습니다.
- f-kr-no-enum: 같은 논문의 "Standardization" 절입니다. 원문은 "By 1982 it was clear that C needed formal standardization. The best approximation to a standard, the first edition of K&R, no longer described the language in actual use; in particular, it mentioned neither the void or enum types"입니다.
- f-enum-1989, f-anon-2011: cppreference 연표의 1989년 항목에 있는 "new features: volatile, enum, signed, void, locales"와 2011년 항목에 있는 "anonymous structures and unions"입니다.

## 17장 — 동적 메모리

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-kr-calloc | 1978 | C 언어를 처음 설명한 1978년의 책은 표준 라이브러리에 calloc 함수와 cfree 함수가 있다고 적었고, malloc 함수는 다루지 않았습니다. 그 대신 alloc과 free라는 이름으로 메모리 관리 함수를 만드는 간단한 예를 실었습니다. | https://en.wikipedia.org/wiki/C_dynamic_memory_allocation | 2026-12-13
f-malloc-v7 | 1979 | 6판 유닉스의 문서에는 메모리를 빌리고 돌려주는 기본 함수로 alloc과 free가 나옵니다. 지금과 같은 꼴의 malloc과 free는 1979년에 나온 7판 유닉스의 설명서에 온전히 적혔습니다. | https://en.wikipedia.org/wiki/C_dynamic_memory_allocation | 2026-12-13
f-malloc-burden | 1993 | 1993년에 발표한 논문에서 데니스 리치는, 스택 바깥에서 그때그때 빌리는 저장 공간은 라이브러리 함수로만 얻을 수 있고 관리하는 부담은 프로그래머에게 있다고 적었습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13
f-no-gc | 1993 | 같은 논문에서 리치는 C 언어가 자동 쓰레기 수집과는 맞지 않는다고 적었습니다. 자동 쓰레기 수집은 더 쓰지 않는 메모리를 프로그램이 직접 돌려주지 않아도 찾아서 거두는 방식입니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13

- f-kr-calloc, f-malloc-v7: 영어판 위키백과 "C dynamic memory allocation" 문서의 "Rationale" 절입니다. 원문은 "The original description of C indicated that calloc() and cfree() were in the standard library, but not malloc(). Code for a simple model implementation of a storage manager for Unix was given with alloc() and free() as the user interface functions"와 "The 6th Edition Unix documentation gives alloc() and free() as the low-level memory allocation functions. The malloc() and free() routines in their modern form are completely described in the 7th Edition Unix manual"입니다. 1979년은 같은 위키백과의 "Version 7 Unix" 문서가 적은 첫 배포 연도입니다.
- f-malloc-burden, f-no-gc: 리치의 논문 "Critique" 절입니다. 원문은 "Off-stack, dynamically-allocated storage is provided only by a library routine and the burden of managing it is placed on the programmer: C is hostile to automatic garbage collection"입니다. 앞의 것은 14장의 f-off-stack과 같은 문장입니다. 연도는 논문을 발표한 해입니다.

## 18장 — 함수 포인터

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-quicksort-1959 | 1959 | 토니 호어는 모스크바에서 방문 학생으로 지내던 1959년에 퀵 정렬을 고안했습니다. 기계 번역을 하려면 러시아어 낱말을 사전에서 찾기 전에 정렬해야 했습니다. C 라이브러리의 qsort는 여기에서 이름을 얻었습니다. | https://en.wikipedia.org/wiki/Quicksort | 2026-12-13
f-qsort-v2 | 1972 | qsort 함수는 1972년의 유닉스 2판에 어셈블리 언어로 쓴 라이브러리 함수로 처음 나타났습니다. 그때는 비교하는 함수를 바꿔 넣을 수 없었습니다. | https://en.wikipedia.org/wiki/Qsort | 2026-12-13
f-qsort-v4 | 1973 | 유닉스 4판에는 C 언어로 쓴 qsort 함수가 들어갔습니다. 부르는 방법은 지금의 표준과 같습니다. | https://en.wikipedia.org/wiki/Qsort | 2026-12-13
f-qsort-c89 | 1989 | qsort 함수는 1989년의 ANSI C 표준에 들어갔습니다. | https://en.wikipedia.org/wiki/Qsort | 2026-12-13
f-fp-pf | 1993 | 1993년에 발표한 논문에서 데니스 리치는, 함수가 돌려준 값을 따라가는 *fp()와 포인터가 가리키는 함수를 부르는 (*pf)()를 예로 들어 C 언어의 표기에 괄호가 필요한 까닭을 설명했습니다. | https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html | 2026-12-13

- f-quicksort-1959: 영어판 위키백과 "Quicksort" 문서의 "History" 절입니다. 원문은 "The quicksort algorithm was developed in 1959 by Tony Hoare while he was a visiting student at Moscow State University"와 "he needed to sort the words in Russian sentences before looking them up in a Russian-English dictionary", "Hence, it lent its name to the C standard library subroutine qsort"입니다.
- f-qsort-v2, f-qsort-v4, f-qsort-c89: 영어판 위키백과 "qsort" 문서의 "History" 절입니다. 원문은 "A qsort function appears in Version 2 Unix in 1972 as a library assembly language subroutine", "the lack of a replaceable comparison function", "Version 4 Unix adds a C implementation, with an interface equivalent to the standard", "The function was standardized in ANSI C (1989)"입니다. 4판의 연도는 f-v4-1973 줄을 따랐습니다.
- f-fp-pf: 리치의 논문 "Critique" 절입니다. 원문은 "to distinguish indirection through the value returned by a function from calling a function designated by a pointer, one writes *fp() and (*pf)() respectively"입니다.

## 19장 — 연결 리스트

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-list-1956 | 1956 | 1955년에서 1956년 사이에 앨런 뉴얼, 클리프 쇼, 허버트 사이먼이 컴퓨터에서 처음으로 연결 리스트를 구현했습니다. 이들이 만든 IPL 언어의 중심이 되는 자료 구조였습니다. 다음에 올 것의 첫 낱말을 적어 차례를 잇는 방법은 훨씬 오래되어, 고대의 두루마리와 초기의 인쇄본에도 쓰였습니다. | https://en.wikipedia.org/wiki/Linked_list | 2026-12-13
f-list-figure | 1957 | 노드를 네모 칸으로, 다음 노드를 화살표로 나타내는 그림은 뉴얼과 쇼가 1957년에 발표한 글에 나옵니다. 지금도 연결 리스트를 설명할 때 쓰는 그림입니다. | https://en.wikipedia.org/wiki/Linked_list | 2026-12-13
f-lisp-1958 | 1958 | 존 매카시가 1958년에 만든 LISP 언어의 이름은 리스트 처리기라는 뜻입니다. 연결 리스트는 이 언어의 중요한 자료 구조입니다. | https://en.wikipedia.org/wiki/Linked_list | 2026-12-13
f-list-turing | 1975 | 앨런 뉴얼과 허버트 사이먼은 1975년에 튜링상을 받았습니다. 이유에는 인공지능과 함께 리스트 처리에 기여한 일도 들어 있습니다. | https://en.wikipedia.org/wiki/Linked_list | 2026-12-13

- 네 사실 모두 영어판 위키백과 "Linked list" 문서의 "History" 절입니다. f-list-1956의 원문은 "The first implementation of linked listing in the computer-science context was developed in 1955–1956 by Allen Newell, Cliff Shaw, and Herbert A. Simon"이고, 두루마리와 인쇄본 이야기는 같은 절의 첫 문단입니다. f-list-figure는 "The now-classic diagram consisting of blocks representing list nodes with arrows pointing to successive list nodes appears in Programming the Logic Theory Machine by Newell and Shaw in Proc. WJCC, February 1957", f-lisp-1958은 "LISP, standing for list processor, was created by John McCarthy in 1958", f-list-turing은 "recognized with the ACM Turing Award in 1975 for having made basic contributions to artificial intelligence, the psychology of human cognition, and list processing"입니다.

## 20장 — 전처리기

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-macro-1959 | 1959 | 벨 연구소에는 글을 다른 글로 바꿔 쓰는 매크로 언어의 오랜 전통이 있었습니다. 1959년에 더글러스 이스트우드와 더글러스 매킬로이가 시작한 것이며, C 전처리기도 이 전통 위에 있습니다. | https://en.wikipedia.org/wiki/C_preprocessor | 2026-12-13
f-cpp-args | 1973 | 전처리기가 생긴 지 얼마 지나지 않아 먼저 마이크 레스크가, 이어서 존 라이저가 손을 보았습니다. 이때 인자를 받는 매크로와 조건부 컴파일이 더해졌습니다. | https://en.wikipedia.org/wiki/C_preprocessor | 2026-12-13

- f-macro-1959, f-cpp-args: 영어판 위키백과 "C preprocessor" 문서의 "History" 절입니다. 원문은 "The C preprocessor was part of a long macro-language tradition at Bell Labs, which was started by Douglas Eastwood and Douglas McIlroy in 1959"와 "It was extended shortly after, firstly by Mike Lesk and then by John Reiser, to add arguments to macros and to support conditional compilation"입니다. f-cpp-args의 연도는 "shortly after"를 f-cpp-1972의 뒤로 보고 1973년으로 적었습니다.
- 이 장은 8장의 f-cpp-1972, f-cpp-optional도 씁니다.

## 21장 — 여러 파일로 나누기

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-unix-c-1973 | 1973 | 1973년, 유닉스 4판이 C 언어로 다시 쓰였습니다. 운영체제처럼 크고 복잡한 프로그램은 어셈블리 언어로 써야 한다는 것이 그때의 상식이었습니다. | https://en.wikipedia.org/wiki/History_of_Unix | 2026-12-13
f-make-1976 | 1976 | 1976년 4월, 벨 연구소의 스튜어트 펠드먼이 make의 초기 판을 완성했습니다. 파일 사이의 관계와 바뀐 때를 보고, 다시 번역해야 할 것만 골라 주는 도구입니다. | https://en.wikipedia.org/wiki/Make_(software) | 2026-12-13
f-make-morning | 1976 | 펠드먼이 make를 만든 계기는 동료 스티브 존슨의 하소연이었습니다. 존슨은 고친 파일을 다시 컴파일하지 않은 줄 모르고 올바른 프로그램을 디버깅하며 아침을 날렸습니다. 펠드먼도 전날 저녁 같은 일을 겪었습니다. | https://en.wikipedia.org/wiki/Make_(software) | 2026-12-13
f-make-2003 | 2003 | 스튜어트 펠드먼은 make를 만든 공로로 2003년에 ACM 소프트웨어 시스템 상을 받았습니다. | https://en.wikipedia.org/wiki/Make_(software) | 2026-12-13

- f-unix-c-1973: 영어판 위키백과 "History of Unix" 문서입니다. 원문은 "In 1973, Version 4 Unix was rewritten in the higher-level language C, contrary to the general notion at the time that an operating system's complexity and sophistication required it to be written in assembly language"입니다.
- f-make-1976, f-make-2003: 영어판 위키백과 "Make (software)" 문서의 "Origin" 절입니다. 원문은 "An early version was completed in April 1976"와 "Feldman received the 2003 ACM Software System Award for authoring Make"입니다.
- f-make-morning: 같은 절이 옮겨 실은 펠드먼의 말입니다. 원문은 "Make originated with a visit from Steve Johnson (author of yacc, etc.), storming into my office, cursing the Fates that had caused him to waste a morning debugging a correct program", "As I had spent a part of the previous evening coping with the same disaster", "turned into Make that weekend"입니다. 장면에는 두 사람의 이름을 쓰지 않았습니다.

## 22장 — 파일 입출력

id | 연도 | 사실 | 출처 URL | 확인일
---|---|---|---|---
f-stdio-v7 | 1979 | C의 파일 입출력 함수들은 마이크 레스크가 1970년대 초에 벨 연구소에서 만든 이식 가능한 입출력 꾸러미에서 이어졌고, 유닉스 7판에서 정식으로 유닉스의 일부가 되었습니다. | https://en.wikipedia.org/wiki/C_file_input/output | 2026-12-13

- f-stdio-v7: 영어판 위키백과 "C file input/output" 문서의 첫 문단입니다. 원문은 "The functionality descends from a "portable I/O package" written by Mike Lesk at Bell Labs in the early 1970s, and officially became part of the Unix operating system in Version 7"입니다. 1979년은 f-malloc-v7 줄과 같은 근거입니다.
- 이 장은 4장의 f-lesk-io, f-kr-stdio, 5장의 f-c89-1989, 6장의 f-c23-2024도 씁니다.

## 뺀 사실

- **B 언어를 켄 톰슨, 데니스 리치 두 사람이 함께 만들었다는 설명:** 위키백과 B 문서의 첫 문단에 있는 설명입니다("developed at Bell Labs circa 1969 by Ken Thompson and Dennis Ritchie"). 하지만 리치 본인의 논문과 위키백과 C 문서에서는 B 언어가 켄 톰슨의 언어입니다. 출처끼리 엇갈리므로 공동 개발설은 쓰지 않고, f-b-thompson 줄만 씁니다.
- **hello, world 문구가 1967년 BCPL 언어에서 비롯했다는 설:** 위키백과에는 Jargon File의 이 주장이 소개되어 있지만, 어느 쪽이 맞는지 결론이 없습니다. 확인할 수 없으므로 뺍니다. 같은 까닭으로 1972년 입문서를 최초의 판으로 단정하지 않습니다.
- **유닉스의 첫 실행이 1969년 PDP-7에서였다는 연도:** 리치의 논문 문장("Not long after Unix first ran on the PDP-7, in 1969, Doug McIlroy created ...")에서 1969년이 유닉스의 첫 실행에 붙는지, 더글러스 매킬로이의 TMG 구현에 붙는지 분명하지 않습니다. 확인할 수 없으므로 뺍니다.
- **& 연산자와 == 연산자의 우선순위 문제:** 리치의 논문에 나오지만, 장면과 역사 상자에 쓸 연도가 없습니다. 연도를 지어내지 않으려고 뺍니다.
- **확인하지 못한 상태였던 두 사실은 확인해서 넣었습니다:** 3장의 `=+` → `+=`(연도와 경위)와 4장의 이식 가능한 입출력 라이브러리를 만든 사람입니다. 둘 다 리치의 논문에서 확인했습니다(f-assign-1976 줄, f-lesk-io 줄). 경위의 다른 쪽 설명은 위키백과에서 확인했습니다(f-assign-why 줄).

## 장별 쓸 수 있는 사실

| 장 | 개수 | id |
|---|---|---|
| 1 | 6 | f-b-1969, f-b-thompson, f-c-1972, f-c-letter, f-hello-1972, f-hello-1978 |
| 2 | 7 | f-b-typeless, f-b-word, f-nb-1971, f-why-types, f-nb-char, f-types-1972, f-types-1973 |
| 3 | 7 | f-b-ops-1969, f-incdec-thompson, f-assign-1976, f-assign-why, f-thompson-1972, f-kernel-1973, f-v4-1973 |
| 4 | 5 | f-portable-io-1972, f-lesk-io, f-kr-1978, f-kr-stdio, f-kr-roles |
| 5 | 6 | f-andor-snyder, f-std-need-1982, f-x3j11-1983, f-c89-1989, f-c90-1990, f-portable-io-1972 |
| 6 | 5 | f-c99-for, f-c99-more, f-c11-2011, f-c17-2018, f-c23-2024 |
| 7 | 6 | f-switch-break, f-unsigned-why, f-cast-algol, f-promotion-1989, f-types-1973, f-c99-more |
| 8 | 3 | f-b-array, f-cpp-1972, f-cpp-optional |
| 9 | 3 | f-proto-1989, f-old-decl, f-c99-implicit |
| 10 | 4 | f-ptr-index, f-ptr-star, f-ptr-word, f-ptr-int |
| 11 | 4 | f-byte-address, f-array-decay, f-empty-brackets, f-const-1989 |
| 12 | 3 | f-b-string, f-terminator-why, f-string-array |
| 13 | 4 | f-string-cost, f-snprintf-1999, f-gets-2007, f-gets-2011 |
| 14 | 3 | f-no-nested, f-two-durations, f-off-stack |
| 15 | 5 | f-struct-dir, f-struct-before, f-struct-assign, f-arrow-loose, f-designated-1999 |
| 16 | 5 | f-union-1973, f-algol-union, f-kr-no-enum, f-enum-1989, f-anon-2011 |
| 17 | 4 | f-kr-calloc, f-malloc-v7, f-malloc-burden, f-no-gc |
| 18 | 5 | f-quicksort-1959, f-qsort-v2, f-qsort-v4, f-qsort-c89, f-fp-pf |
| 19 | 4 | f-list-1956, f-list-figure, f-lisp-1958, f-list-turing |
| 20 | 4 | f-macro-1959, f-cpp-1972, f-cpp-args, f-cpp-optional |
| 21 | 4 | f-unix-c-1973, f-make-1976, f-make-morning, f-make-2003 |
| 22 | 5 | f-lesk-io, f-kr-stdio, f-stdio-v7, f-c89-1989, f-c23-2024 |

모든 장에 쓸 수 있는 사실이 2개 이상입니다.

- 장면에서 실존 인물은 설계 §6.3의 별호로만 부릅니다(벨 연구문 리치 대사부, 톰슨 노사, 커니핸 서생, X3J11 맹약회). 마이크 레스크, 앨런 스나이더 두 사람은 아직 별호가 없습니다. 장면에 넣으려면 먼저 별호를 정해야 하고, 그전에는 역사 상자에만 씁니다. 4장 서막의 장면은 마이크 레스크의 일을 다루지만, 이름 없이 "벨 연구문의 한 고수"라고만 부릅니다. 5장 서막의 장면도 앨런 스나이더의 제안을 다루지만, 이름 없이 "한 고수"라고만 부릅니다.
