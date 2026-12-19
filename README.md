# OpenTTD 15.3 · 세계 도시 웹판

[게임 열기](https://kwonsoonwha.github.io/transport-web-153-play/) · [원본 소스](source.zip) · [GPL 2판](COPYING.md) · [기여자](CREDITS.md) · [원본 설명서](UPSTREAM.md)

비공식 웹 빌드입니다. 상단에서 화면 언어와 새 지도의 도시 이름 방식을 따로 고르고 적용하세요. 게임을 먼저 저장하세요. 캐시 새로고침은 게임 파일의 URL을 바꿔 다시 받는 기능입니다. 저장 데이터와 다른 사이트의 캐시를 지우지 않습니다. 브라우저의 사이트 데이터는 저장 게임을 담고 있으므로 직접 삭제하면 저장 게임을 잃을 수 있습니다. 최신 데스크톱 브라우저를 권장합니다. 음악과 효과음은 꺼져 있습니다.

## 언어 및 지명

원본의 언어팩 66개를 포함합니다. 원본 번역률에는 차이가 있습니다. 인도네시아어는 원본 언어팩입니다. 추가 20개는 비공식 초벌 부분 번역입니다. 언어마다 메뉴, 지도 생성, 저장과 불러오기, 운송, 날짜 등 241개 항목에 번역이나 지역별 표기를 적용했습니다. 일부 날짜는 숫자 또는 영어로 표시되며 미번역 문구는 영어로 나옵니다. 국가 이름은 가능한 경우 CLDR 지역 이름을 사용합니다. 글자가 이어지는 문자 일부는 배포 전에 모양을 만들어 둡니다. 오른쪽에서 왼쪽으로 읽는 언어의 혼합 문장과 사용자 입력은 표시가 불완전할 수 있습니다. 신규 번역은 원어민 검수가 필요합니다.

 - te_IN · Telugu · తెలుగు
 - yue_HK · Cantonese · 廣東話
 - jv_ID · Javanese · Basa Jawa
 - sd_PK · Sindhi · سنڌي
 - ha_NG · Hausa · Hausa
 - bn_BD · Bengali · বাংলা
 - tt_RU · Tatar · Татарча
 - am_ET · Amharic · አማርኛ
 - nah_MX · Nahuatl · Nāhuatl
 - fil_PH · Filipino · Filipino
 - ln_CD · Lingala · Lingála
 - ku_TR · Kurdish (Kurmanji) · Kurmancî
 - sw_TZ · Swahili · Kiswahili
 - zu_ZA · Zulu · IsiZulu
 - ki_KE · Kikuyu · Gĩkũyũ
 - my_MM · Burmese · မြန်မာ
 - lg_UG · Luganda · Luganda
 - ps_AF · Pashto · پښتو
 - uz_UZ · Uzbek · Oʻzbekcha
 - ak_GH · Akan · Akan

기존 21개 지명 방식에 다음 국가별 방식 28개를 더했습니다. 실제 지명 예시와 접두어 및 구역 번호를 이용해 가상 지명도 만듭니다. 국가 목록은 [2026년 인구 추정치](https://www.worldometers.info/world-population/population-by-country/) 상위 20개국에 대한민국과 추가 언어 관련 국가를 포함한 것입니다. 이 웹판에서 추가한 지명 형식이 있는 저장 파일은 원본이나 다른 버전에서 열리지 않을 수 있습니다. 기존 지명과 기존 저장은 별도로 보관하세요.

대한민국, 인도, 중국, 미국, 인도네시아, 파키스탄, 나이지리아, 브라질, 방글라데시, 러시아, 에티오피아, 멕시코, 일본, 이집트, 필리핀, 콩고민주공화국, 베트남, 이란, 튀르키예, 독일, 탄자니아, 남아프리카공화국, 케냐, 미얀마, 우간다, 아프가니스탄, 우즈베키스탄, 가나

## 변경 사항 및 재현 방법

2026-12-19에 게임의 지명 생성기, 언어 목록, 글꼴, 로더를 수정했습니다. 변경점과 추가 코드의 라이선스는 GPL-2.0-only입니다. 원본의 제3자 고지와 각 글꼴, 그래픽 라이선스도 함께 제공합니다. 보증은 없습니다.

1. [engine.yml](engine.yml)과 [languages.yml](languages.yml)에 포함된 소스, 변환 코드와 명령을 각각 Ubuntu 24.04에서 실행합니다. 두 빌드는 같은 OpenTTD 15.3 소스와 지명 목록을 사용합니다. 배포한 source.zip을 사용할 수 있습니다. Emscripten 3.1.57과 FreeType, SDL2, libpng, zlib 및 liblzma 포트가 사용됩니다. 결과 폴더는 web과 bundle입니다.
2. [OpenGFX 8.0](https://cdn.openttd.org/opengfx-releases/8.0/opengfx-8.0-all.zip)의 opengfx-8.0.tar를 gfx에 둡니다. [그래픽 소스](OpenGFX-8.0-source.zip), [설명](OpenGFX-README.txt), [라이선스](OpenGFX-LICENSE.txt)를 참고하세요.
3. Node.js로 node pack.cjs를 실행합니다. [frame.html](frame.html)과 [boot.js](boot.js)는 웹 화면과 초기화 코드입니다. site 폴더를 정적 웹 서버로 제공합니다.

Rail Atlas는 Noto의 윤곽과 미리 조합한 글리프를 사용한 수정 글꼴입니다. SIL OFL 1.1로 제공됩니다. [Noto Core 고지](Noto-Core-LICENSE.txt), [Noto CJK 고지](Noto-CJK-LICENSE.txt), [나눔고딕 고지](Nanum-LICENSE.txt)를 참고하세요.
