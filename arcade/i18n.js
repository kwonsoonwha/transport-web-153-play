'use strict';
// 로비의 언어. 처음에는 기기 언어를 따르고, 맞는 언어가 없으면 영어. 고른 언어는 이 브라우저에 저장한다.
// 게임의 이름과 설명은 games.json 의 i18n 에서 온다(각 게임의 game.json). 없으면 영어, 영어도 없으면 한국어.
window.LobbyText = (() => {
  const NAMES = { ko:'한국어', en:'English', ja:'日本語', 'zh-Hans':'简体中文', 'zh-Hant':'繁體中文', es:'Español', 'pt-BR':'Português (Brasil)', fr:'Français', de:'Deutsch', ru:'Русский' };
  const KEYS = ['brand','lobby','search','view','cards','list','sort','all','favorite','recent','loading','shelf','legend','close','start','startOf','addStar','dropStar','info','infoOf','version','best','none','points','runs','times','last','controls','count','noResult','noFavorite','noRecent','empty','showAll','failed','again','language','players','playersTo'];
  const ROWS = {
    ko: ['레트로 아케이드','게임 로비','게임 이름 또는 장르 검색','보기 방식','카드 보기','목록 보기','게임 분류','전체 게임','즐겨찾기','최근 실행','게임 목록을 불러오는 중입니다.','게임 목록','게임은 새 탭에서 열립니다. 즐겨찾기와 실행 기록은 이 브라우저에 저장됩니다.','닫기','시작','{0} 시작 (새 탭)','{0} 즐겨찾기 추가','{0} 즐겨찾기 해제','정보','{0} 정보 및 조작 방법','버전 {0}','최고 점수','기록 없음','{0}점','실행','{0}회','최근 실행','조작 방법','{0}개','검색 결과가 없습니다.','게임 표지의 별을 눌러 즐겨찾기에 추가하세요.','실행한 게임이 여기에 표시됩니다.','등록된 게임이 없습니다.','전체 게임 보기','게임 목록을 불러오지 못했습니다.','다시 불러오기','언어','{0}인','{0}~{1}인'],
    en: ['Retro Arcade','Game Lobby','Search by name or genre','Layout','Card view','List view','Filter games','All games','Favorites','Recently played','Loading the games…','Games','Games open in a new tab. Favorites and play history are stored in this browser.','Close','Play','Play {0} (new tab)','Add {0} to favorites','Remove {0} from favorites','Info','{0}: info and controls','Version {0}','Best score','None yet','{0} pts','Played','{0}×','Last played','Controls','{0} games','No games found.','Press the star on a game to add it to your favorites.','Games you have played appear here.','There are no games yet.','Show all games','The games could not be loaded.','Try again','Language','{0} player','{0}–{1} players'],
    ja: ['レトロアーケード','ゲームロビー','ゲーム名・ジャンルで検索','表示方法','カード表示','リスト表示','ゲームの分類','すべて','お気に入り','最近遊んだ','ゲーム一覧を読み込んでいます。','ゲーム一覧','ゲームは新しいタブで開きます。お気に入りとプレイ履歴はこのブラウザに保存されます。','閉じる','スタート','{0}を始める（新しいタブ）','{0}をお気に入りに追加','{0}をお気に入りから外す','情報','{0}の情報と操作方法','バージョン {0}','最高得点','記録なし','{0}点','プレイ','{0}回','最後に遊んだ日','操作方法','{0}本','見つかりませんでした。','ゲームの星を押すとお気に入りに追加できます。','遊んだゲームがここに表示されます。','ゲームがまだありません。','すべてのゲームを見る','ゲーム一覧を読み込めませんでした。','もう一度読み込む','言語','{0}人','{0}～{1}人'],
    'zh-Hans': ['复古街机','游戏大厅','搜索游戏名称或类型','显示方式','卡片显示','列表显示','游戏分类','全部游戏','收藏','最近玩过','正在加载游戏列表。','游戏列表','游戏会在新标签页中打开。收藏和游玩记录保存在此浏览器中。','关闭','开始','开始{0}（新标签页）','收藏{0}','取消收藏{0}','详情','{0}的详情与操作方法','版本 {0}','最高分','暂无记录','{0}分','游玩','{0}次','上次游玩','操作方法','{0}款','没有找到游戏。','点按游戏封面上的星星即可收藏。','玩过的游戏会显示在这里。','还没有游戏。','查看全部游戏','无法加载游戏列表。','重新加载','语言','{0}人','{0}～{1}人'],
    'zh-Hant': ['復古街機','遊戲大廳','搜尋遊戲名稱或類型','顯示方式','卡片顯示','清單顯示','遊戲分類','全部遊戲','收藏','最近玩過','正在載入遊戲清單。','遊戲清單','遊戲會在新分頁中開啟。收藏和遊玩紀錄儲存在此瀏覽器中。','關閉','開始','開始{0}（新分頁）','收藏{0}','取消收藏{0}','詳情','{0}的詳情與操作方法','版本 {0}','最高分','尚無紀錄','{0}分','遊玩','{0}次','上次遊玩','操作方法','{0}款','找不到遊戲。','點按遊戲封面上的星星即可收藏。','玩過的遊戲會顯示在這裡。','還沒有遊戲。','查看全部遊戲','無法載入遊戲清單。','重新載入','語言','{0}人','{0}～{1}人'],
    es: ['Arcade Retro','Sala de juegos','Buscar por nombre o género','Vista','Ver como tarjetas','Ver como lista','Filtrar juegos','Todos','Favoritos','Recientes','Cargando los juegos…','Juegos','Los juegos se abren en una pestaña nueva. Los favoritos y el historial se guardan en este navegador.','Cerrar','Jugar','Jugar a {0} (pestaña nueva)','Añadir {0} a favoritos','Quitar {0} de favoritos','Info','{0}: información y controles','Versión {0}','Mejor puntuación','Sin récord','{0} pts','Partidas','{0}','Última vez','Controles','{0} juegos','No se encontró ningún juego.','Pulsa la estrella de un juego para añadirlo a favoritos.','Aquí aparecerán los juegos que hayas jugado.','Todavía no hay juegos.','Ver todos los juegos','No se pudieron cargar los juegos.','Reintentar','Idioma','{0} jugador','{0}-{1} jugadores'],
    'pt-BR': ['Arcade Retrô','Sala de jogos','Buscar por nome ou gênero','Exibição','Ver em cartões','Ver em lista','Filtrar jogos','Todos','Favoritos','Recentes','Carregando os jogos…','Jogos','Os jogos abrem em uma nova aba. Os favoritos e o histórico ficam salvos neste navegador.','Fechar','Jogar','Jogar {0} (nova aba)','Adicionar {0} aos favoritos','Remover {0} dos favoritos','Info','{0}: informações e controles','Versão {0}','Melhor pontuação','Sem recorde','{0} pts','Partidas','{0}','Última vez','Controles','{0} jogos','Nenhum jogo encontrado.','Toque na estrela de um jogo para adicioná-lo aos favoritos.','Os jogos que você jogou aparecem aqui.','Ainda não há jogos.','Ver todos os jogos','Não foi possível carregar os jogos.','Tentar de novo','Idioma','{0} jogador','{0} a {1} jogadores'],
    fr: ['Arcade rétro','Salle de jeux','Chercher par nom ou genre','Affichage','Afficher en cartes','Afficher en liste','Filtrer les jeux','Tous','Favoris','Récents','Chargement des jeux…','Jeux','Les jeux s’ouvrent dans un nouvel onglet. Les favoris et l’historique sont enregistrés dans ce navigateur.','Fermer','Jouer','Jouer à {0} (nouvel onglet)','Ajouter {0} aux favoris','Retirer {0} des favoris','Infos','{0} : infos et commandes','Version {0}','Meilleur score','Aucun score','{0} pts','Parties','{0}','Dernière partie','Commandes','{0} jeux','Aucun jeu trouvé.','Appuyez sur l’étoile d’un jeu pour l’ajouter aux favoris.','Les jeux auxquels vous avez joué apparaissent ici.','Il n’y a pas encore de jeu.','Voir tous les jeux','Impossible de charger les jeux.','Réessayer','Langue','{0} joueur','{0} à {1} joueurs'],
    de: ['Retro-Arcade','Spiele-Lobby','Nach Name oder Genre suchen','Ansicht','Kartenansicht','Listenansicht','Spiele filtern','Alle Spiele','Favoriten','Zuletzt gespielt','Spiele werden geladen …','Spiele','Spiele öffnen sich in einem neuen Tab. Favoriten und Verlauf werden in diesem Browser gespeichert.','Schließen','Spielen','{0} spielen (neuer Tab)','{0} zu Favoriten hinzufügen','{0} aus Favoriten entfernen','Info','{0}: Infos und Steuerung','Version {0}','Bestleistung','Noch keine','{0} Pkt.','Gespielt','{0}×','Zuletzt gespielt','Steuerung','{0} Spiele','Keine Spiele gefunden.','Tippe auf den Stern eines Spiels, um es zu den Favoriten hinzuzufügen.','Hier erscheinen Spiele, die du gespielt hast.','Es gibt noch keine Spiele.','Alle Spiele anzeigen','Die Spiele konnten nicht geladen werden.','Erneut versuchen','Sprache','{0} Spieler','{0}–{1} Spieler'],
    ru: ['Ретро-аркада','Игровое лобби','Поиск по названию или жанру','Вид','Карточки','Список','Фильтр игр','Все игры','Избранное','Недавние','Загружаем игры…','Игры','Игры открываются в новой вкладке. Избранное и история хранятся в этом браузере.','Закрыть','Играть','Играть в {0} (новая вкладка)','Добавить {0} в избранное','Убрать {0} из избранного','Инфо','{0}: описание и управление','Версия {0}','Лучший счёт','Пока нет','{0} очк.','Запусков','{0}','Последний запуск','Управление','Игр: {0}','Игры не найдены.','Нажмите на звезду на обложке, чтобы добавить игру в избранное.','Здесь появятся игры, в которые вы играли.','Игр пока нет.','Показать все игры','Не удалось загрузить список игр.','Повторить','Язык','{0} игрок','{0}–{1} игрока']
  };
  const saved = 'arcade.lang';
  function match(code) {
    const p = String(code||'').replace('_','-').toLowerCase().split('-');
    if (p[0]==='zh'||p[0]==='yue') return p.includes('hant')||!p.includes('hans')&&(p[0]==='yue'||p.some(x=>['tw','hk','mo'].includes(x)))?'zh-Hant':'zh-Hans';
    if (p[0]==='pt') return 'pt-BR';
    return ROWS[p[0]]?p[0]:'';
  }
  function device() { for (const c of navigator.languages?.length?navigator.languages:[navigator.language]) { const l=match(c); if (l) return l; } return 'en'; }
  function stored() { try { const l=localStorage.getItem(saved); return ROWS[l]?l:''; } catch { return ''; } }
  let now = stored()||device();
  const fill = (s,args) => s.replace(/\{(\d)\}/g,(_,i)=>args[i]??'');
  const text = (key,...args) => fill(ROWS[now][KEYS.indexOf(key)]??ROWS.en[KEYS.indexOf(key)]??key,args);
  function players(s) { // 게임이 따로 번역하지 않은 "1인", "1~2인"
    const m=/^(\d+)(?:\s*[~\-–]\s*(\d+))?인$/.exec(s||''); return m?(m[2]?text('playersTo',m[1],m[2]):m[1]==='1'?text('players',1):text('playersTo',m[1],m[1])):s;
  }
  function game(g,key) {
    if (now==='ko') return g[key];
    const own=g.i18n?.[now]?.[key]??g.i18n?.en?.[key];
    return own??(key==='players'?players(g[key]):g[key]);
  }
  function apply() {
    document.documentElement.lang=now;
    document.title=text('lobby')+' · '+text('brand');
    for (const el of document.querySelectorAll('[data-t]')) el.textContent=text(el.dataset.t);
    for (const el of document.querySelectorAll('[data-t-label]')) { const s=text(el.dataset.tLabel); el.setAttribute('aria-label',s); if (el.title||el.dataset.tTitle!==undefined) el.title=s; if (el.tagName==='INPUT') el.placeholder=s; }
  }
  function pick(l) { if (!ROWS[l]) return; now=l; try { localStorage.setItem(saved,l); } catch {} apply(); }
  for (const l in ROWS) if (ROWS[l].length!==KEYS.length) console.error('로비 번역 수가 다릅니다',l,ROWS[l].length,KEYS.length);
  return { NAMES, KEYS, ROWS, text, game, pick, apply, match, sync(){const l=stored(); if(l&&l!==now){now=l;apply();return true;} return false;}, get now(){return now;}, get locale(){return {'zh-Hans':'zh-CN','zh-Hant':'zh-TW'}[now]||now;} };
})();
