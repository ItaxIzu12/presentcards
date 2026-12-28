import type { Language } from "./languages";

// Everything the recipients' page says around the card. Before the card is
// there it speaks the language of the reader's browser, then that of the card.
// Languages besides German and English still need a native reader, as do the
// texts in world-words.ts.

type PageWords = {
  title: string;
  skip: string;
  home: string;
  loading: string;
  incomplete: string;
  expired: string;
  unavailable: string;
  unavailableHint: string;
  failed: string;
  failedHint: string;
  retry: string;
  /** For one person, for several, respectful. */
  open: string | [string, string, string];
  sent: string;
  about: string;
  privacy: string;
  imprint: string;
};
export const pageWords: Record<Language, PageWords> = {
  de: {
    title: "Eine Grußkarte für dich",
    skip: "Zum Inhalt",
    home: "Sealday Startseite",
    loading: "Karte wird geladen …",
    incomplete: "Öffne bitte den vollständigen Grußkartenlink, den du erhalten hast.",
    expired: "Diese Karte ist abgelaufen.",
    unavailable: "Diese Karte ist gerade nicht verfügbar.",
    unavailableHint:
      "Karten lassen sich nur rund um ihren Tag öffnen. Vielleicht ist es noch zu früh, oder der Tag ist schon vorbei. Sonst hilft die Person weiter, die den Link geschickt hat.",
    failed: "Die Karte konnte nicht geladen werden.",
    failedHint: "Vielleicht ist die Verbindung unterbrochen.",
    retry: "Noch einmal versuchen",
    open: ["Deine Karte öffnen", "Eure Karte öffnen", "Ihre Karte öffnen"],
    sent: "Mit Sealday verschickt.",
    about: "Sealday erinnert an die Tage, die Menschen wichtig sind, und macht daraus eine Karte wie diese.",
    privacy: "Datenschutz",
    imprint: "Impressum",
  },
  en: {
    title: "A greeting card for you",
    skip: "Skip to content",
    home: "Sealday home page",
    loading: "Loading your card …",
    incomplete: "Please open the full card link you were sent.",
    expired: "This card has expired.",
    unavailable: "This card isn't available right now.",
    unavailableHint:
      "Cards only open around their day. It may still be too early, or the day may be over. If not, ask the person who sent you the link.",
    failed: "The card couldn't be loaded.",
    failedHint: "Your connection may have dropped.",
    retry: "Try again",
    open: "Open your card",
    sent: "Sent with Sealday.",
    about:
      "Sealday reminds people of the days that matter to someone they care about, and turns them into a card like this one.",
    privacy: "Privacy (German)",
    imprint: "Legal notice (German)",
  },
  fr: {
    title: "Une carte pour vous",
    skip: "Aller au contenu",
    home: "Page d'accueil de Sealday",
    loading: "Chargement de la carte …",
    incomplete: "Ouvrez le lien complet de la carte que vous avez reçue.",
    expired: "Cette carte a expiré.",
    unavailable: "Cette carte n'est pas disponible pour le moment.",
    unavailableHint:
      "Une carte ne s'ouvre qu'autour de son jour. Il est peut-être trop tôt, ou le jour est déjà passé. Sinon, adressez-vous à la personne qui vous a envoyé le lien.",
    failed: "La carte n'a pas pu être chargée.",
    failedHint: "La connexion est peut-être interrompue.",
    retry: "Réessayer",
    open: "Ouvrir la carte",
    sent: "Envoyé avec Sealday.",
    about: "Sealday rappelle les jours importants de ceux qu'on aime et en fait une carte comme celle-ci.",
    privacy: "Confidentialité (en allemand)",
    imprint: "Mentions légales (en allemand)",
  },
  es: {
    title: "Una tarjeta con dedicatoria",
    skip: "Ir al contenido",
    home: "Página de inicio de Sealday",
    loading: "Cargando la tarjeta …",
    incomplete: "Hay que abrir el enlace completo de la tarjeta, tal como llegó.",
    expired: "Esta tarjeta ha caducado.",
    unavailable: "Esta tarjeta no está disponible en este momento.",
    unavailableHint:
      "Las tarjetas solo se abren alrededor de su día. Quizá sea demasiado pronto o el día ya haya pasado. Si no, puede ayudar la persona que envió el enlace.",
    failed: "No se ha podido cargar la tarjeta.",
    failedHint: "Puede que se haya cortado la conexión.",
    retry: "Intentar de nuevo",
    open: "Abrir la tarjeta",
    sent: "Enviado con Sealday.",
    about: "Sealday recuerda los días importantes de la gente querida y los convierte en una tarjeta como esta.",
    privacy: "Privacidad (en alemán)",
    imprint: "Aviso legal (en alemán)",
  },
  it: {
    title: "Un biglietto di auguri",
    skip: "Vai al contenuto",
    home: "Pagina iniziale di Sealday",
    loading: "Caricamento del biglietto …",
    incomplete: "Per vedere il biglietto serve il link completo, così come è arrivato.",
    expired: "Questo biglietto è scaduto.",
    unavailable: "Questo biglietto al momento non è disponibile.",
    unavailableHint:
      "I biglietti si aprono solo intorno al loro giorno. Forse è ancora presto, o il giorno è già passato. Altrimenti può aiutare chi ha inviato il link.",
    failed: "Non è stato possibile caricare il biglietto.",
    failedHint: "Forse la connessione si è interrotta.",
    retry: "Riprova",
    open: "Apri il biglietto",
    sent: "Inviato con Sealday.",
    about: "Sealday ricorda i giorni importanti delle persone care e ne fa un biglietto come questo.",
    privacy: "Privacy (in tedesco)",
    imprint: "Note legali (in tedesco)",
  },
  zh: {
    title: "一张贺卡",
    skip: "跳到内容",
    home: "Sealday 首页",
    loading: "正在打开贺卡……",
    incomplete: "请打开收到的完整贺卡链接。",
    expired: "这张贺卡已经过期。",
    unavailable: "这张贺卡目前无法打开。",
    unavailableHint: "贺卡只能在当天前后打开。也许时间还没到，也许日子已经过了。如有疑问，请联系发送链接的人。",
    failed: "贺卡没有加载成功。",
    failedHint: "网络连接可能中断了。",
    retry: "再试一次",
    open: "打开贺卡",
    sent: "由 Sealday 寄出。",
    about: "Sealday 帮人们记住重要的日子，并把祝福做成这样一张贺卡。",
    privacy: "隐私说明（德语）",
    imprint: "网站信息（德语）",
  },
  "zh-Hant": {
    title: "一張賀卡",
    skip: "跳至內容",
    home: "Sealday 首頁",
    loading: "正在開啟賀卡……",
    incomplete: "請開啟收到的完整賀卡連結。",
    expired: "這張賀卡已經過期。",
    unavailable: "這張賀卡目前無法開啟。",
    unavailableHint: "賀卡只能在當天前後開啟。也許時間還沒到，也許日子已經過了。如有疑問，請聯絡傳送連結的人。",
    failed: "賀卡載入失敗。",
    failedHint: "網路連線可能中斷了。",
    retry: "再試一次",
    open: "打開賀卡",
    sent: "由 Sealday 寄出。",
    about: "Sealday 幫人們記住重要的日子，並把祝福做成這樣一張賀卡。",
    privacy: "隱私權說明（德文）",
    imprint: "網站資訊（德文）",
  },
  ja: {
    title: "カードが届いています",
    skip: "本文へ移動",
    home: "Sealday トップページ",
    loading: "カードを読み込んでいます…",
    incomplete: "受け取ったカードのリンクを、最後まで省略せずに開いてください。",
    expired: "このカードの公開期間は終了しました。",
    unavailable: "このカードは現在開けません。",
    unavailableHint:
      "カードを開けるのは、その日の前後だけです。まだ早いか、すでに終わっているのかもしれません。わからないときは、リンクを送ってくれた方におたずねください。",
    failed: "カードを読み込めませんでした。",
    failedHint: "通信が途切れている可能性があります。",
    retry: "もう一度試す",
    open: "カードを開く",
    sent: "Sealday から送られました。",
    about: "Sealday は大切な人の記念日を知らせ、このようなカードにしてお届けします。",
    privacy: "プライバシー（ドイツ語）",
    imprint: "運営者情報（ドイツ語）",
  },
  ko: {
    title: "카드가 도착했습니다",
    skip: "본문으로 이동",
    home: "Sealday 첫 화면",
    loading: "카드를 불러오는 중입니다…",
    incomplete: "받으신 카드 링크를 전체 주소로 열어 주세요.",
    expired: "이 카드는 기간이 지났습니다.",
    unavailable: "지금은 이 카드를 열 수 없습니다.",
    unavailableHint:
      "카드는 해당 날짜 전후에만 열 수 있습니다. 아직 이르거나 이미 지났을 수 있습니다. 궁금한 점은 링크를 보낸 분께 문의해 주세요.",
    failed: "카드를 불러오지 못했습니다.",
    failedHint: "연결이 끊겼을 수 있습니다.",
    retry: "다시 시도",
    open: "카드 열기",
    sent: "Sealday로 보낸 카드입니다.",
    about: "Sealday는 소중한 사람의 특별한 날을 알려 주고, 이런 카드로 만들어 드립니다.",
    privacy: "개인정보 안내 (독일어)",
    imprint: "사이트 정보 (독일어)",
  },
};
