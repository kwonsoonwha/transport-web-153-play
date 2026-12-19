# OpenTTD 15.3 웹 실행판

[게임 원본](source.zip) · [OpenGFX 원본](OpenGFX-8.0-source.zip) · [GPL 2판](COPYING.md)

OpenTTD 개발팀 및 기여자들이 제작한 게임의 비공식 웹 빌드입니다. 별도 설치 없이 최신 데스크톱 브라우저에서 실행합니다. 첫 설문에서 참여 여부를 선택한 뒤 **새 게임**과 **만들기**를 누르면 새 지도를 시작합니다. 새 브라우저에서는 한국어로 시작합니다. 게임 설정에서 영어도 선택할 수 있습니다. 배경음과 효과음은 비활성화됩니다. 사이트 데이터를 삭제하면 저장 게임을 잃을 수 있습니다.

## 저작권 및 변경 사항

OpenTTD는 [기여자 목록](CREDITS.md)과 [원본 안내](UPSTREAM.md), [GPL 2판](COPYING.md)을 참조하세요. OpenGFX 8.0은 별도 그래픽 세트입니다. [그래픽 기여자 및 고지](OpenGFX-README.txt)와 [라이선스](OpenGFX-LICENSE.txt)를 함께 제공합니다. 보증 없이 제공하며 각 소스에 포함된 타사 저작권과 라이선스 고지는 그대로 적용됩니다.

2026-12-19에 원본 15.3을 Emscripten으로 컴파일하고 JS 파일 목록과 데이터 묶음에 OpenGFX 8.0을 추가했습니다. 한국어와 영어 번역, FreeType과 [나눔고딕](Nanum-LICENSE.txt)을 포함하고 초기 설정 및 로딩 문구를 한국어로 변경했습니다. 게임 규칙은 그대로입니다. 웹 패키징 스크립트는 GPL 2판으로 제공합니다.

## 다시 빌드하기

1. [build.yml](build.yml)의 Ubuntu 환경과 명령을 따릅니다. 배포본에 동봉한 source.zip을 원본 다운로드 대신 사용할 수 있습니다. 원본 소스의 os/emscripten/Dockerfile과 ports/liblzma.py가 사용됩니다. 도구는 [Emscripten 3.1.57](https://github.com/emscripten-core/emscripten/tree/3.1.57)과 해당 버전의 FreeType, SDL2, libpng, zlib 포트를 사용합니다. liblzma는 [XZ 5.4.6](https://github.com/tukaani-project/xz/releases/tag/v5.4.6)입니다.
2. [OpenGFX 8.0](https://cdn.openttd.org/opengfx-releases/8.0/opengfx-8.0-all.zip)을 gfx 폴더에 풀어 gfx/opengfx-8.0.tar를 준비합니다. 그래픽을 직접 빌드하려면 위의 그래픽 원본 ZIP과 해당 README를 참고하세요.
3. 생성된 web 폴더와 gfx 폴더의 상위에서 Node.js로 node pack.cjs를 실행합니다. site 폴더에 생성된 웹 파일을 정적 서버에서 제공합니다. 배포시 이 저장소의 안내와 소스, 라이선스 및 스크립트를 함께 제공합니다. 원본 README.md는 UPSTREAM.md로 보관했습니다.

