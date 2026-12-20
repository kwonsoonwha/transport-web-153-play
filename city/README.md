# OpenTTD 15.3 도시 경제 실험판

[실험판 시작](https://kwonsoonwha.github.io/transport-web-153-play/city/?lang=korean&town=world_kr) · [기본 웹판](https://kwonsoonwha.github.io/transport-web-153-play/)

2026-12-20에 수정한 비공식 싱글플레이 실험판입니다. 새 게임의 세계 생성 창에서 도시 경제를 한 번 눌러 표준을 고르거나 두 번 눌러 경쟁을 선택합니다. 기본값은 사용 안 함입니다. 첫 경제일 이후부터 이용하세요. 실험판은 별도 이름으로 저장하세요. 기존판에서 실험판 저장본을 다시 저장하면 확장 정보가 소실될 수 있습니다.

| 기존 창 | 이용 방법 |
|---|---|
| 도시 이름 클릭 | 아파트 40호의 계약을 확인합니다. 입주 30호라면 대출을 40,000에서 36,000으로 한 단계 줄이고 매입을 확정합니다. 다음 경제일에 잔금을 지급합니다. |
| 도시 정보 | 매입 후 호실을 고르고 모집·수리·분양하거나 임대 조건과 매도 희망가를 정합니다. 담보가 있으면 분양할 수 없습니다. |
| 회사 재정 | 보류액과 최근 전표를 보고 증자·배당·소각·분할 등의 조건을 확인합니다. 표준에서는 개인 지분 과반을 보호합니다. |
| 회사 정보 | 개인과 회사를 전환해 시장가·지정가 주문을 하고 잔량을 취소합니다. |
| 산업 시설 건설과 목록 | 매체를 설립·인수하고 제작 예산·편성·광고 단가를 조절합니다. 단가는 다음 달부터 적용됩니다. |
| 역과 도시 목록 | 실제 하차와 우편 실적 및 도시별 수급을 살펴봅니다. |

확장 금액은 기본 통화 단위입니다. 표시는 한국어로 개발 중입니다. 확장 사업장은 기존 1칸 주택 위에 그려지고 신설 매체는 같은 부지를 공유합니다. 건물 자체를 별도로 건설하거나 철거하는 기능은 아직 없습니다. 운행 점수는 연결 중심지 1개와 대기 신뢰도 0.5를 가정합니다. 토지 개발, 기업 합병과 경영권 행사, 장기 균형 시험 등은 완료되지 않았습니다.

## 건물 원화

PixelLab으로 새로 생성한 투명 PNG를 원래 크기로 제공합니다. 지도는 최대 확대 시 1칸 폭 256픽셀입니다. 로딩 시 여백을 제외하고 비율을 유지해 축소한 뒤 엔진에서 확대 단계별 그림을 만듭니다.

[아파트 448×600](building0.png) · [TV 방송국 600×448](building1.png) · [라디오 방송국 448×600](building2.png) · [신문 인쇄소 600×448](building3.png)

## 구현과 참고 자료

[엔진 변경](city.py) · [경제 모델과 창 동작](city.js) · [모델 시험](test.cjs) · [빌드](engine.yml)

기존 창의 배치와 이벤트 연결은 [OpenTTD 15.3](https://github.com/OpenTTD/OpenTTD/tree/15.3/src)을 따릅니다. [공개 설명서](https://www.enlight.com/capitalism2/manual/Capitalism2_Manual.pdf)의 매도 가격 설정, [기업 금융 안내](https://www.capitalismlab.com/subsidiary-dlc/subsidiary-financial-management/), [도시 수급 영상 46분 04초](https://www.youtube.com/watch?v=u7m_Q8afaak&t=2764s), [방송 편성 영상 10분 03초](https://www.youtube.com/watch?v=zortnoLn0zM&t=603s)를 기능 비교에 활용했습니다. 경제 계산은 이 프로젝트 자체 규칙으로 구현했습니다.

아래의 웹판 재현 절차에서 이 폴더의 engine.yml과 pack.cjs를 사용하고 city.js, building0.png부터 building3.png까지, city.py, release.cjs, test.cjs를 같은 폴더에 둡니다. Node.js 22 이상에서 node test.cjs로 모델을 검사합니다.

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
