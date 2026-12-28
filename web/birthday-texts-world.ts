// Birthday templates in the languages besides German and English, for each
// form of address. Same rules as in wishes.ts: plain, no invented memories,
// no exclamation marks. The names of the groups are German, because they
// belong to the app and not to the card; fitting.ts sorts by them.
//
// Not yet read by anyone who grew up with these languages, see
// language-names.ts. No phrase depends on the gender of the recipient, and none says
// "I" or "we", so they fit one sender as well as several. The respectful
// Spanish and Italian ones avoid "usted" and "Lei", which count people.
import type { Form, Language } from "./app/occasion-cards";
import type { Topic } from "./occasion-texts";
import { group, type Group } from "./wishes";

const topic = (...groups: Group[]): Topic[] => [{ name: "Geburtstag", groups }];

export const birthdayWorld: Partial<Record<Language, Partial<Record<Form, Topic[]>>>> = {
  fr: {
    one: topic(
      group(
        "Herzlich",
        ["Bon anniversaire", "Une pensée pour toi aujourd'hui. Profite bien de ta journée et fais-toi plaisir."],
        ["C'est ton jour", "Une grosse bise pour ton anniversaire. Que l'année qui vient soit douce avec toi."],
        ["Gros bisous pour ton anniversaire", "Que l'année t'apporte une bonne santé, du temps pour toi et beaucoup de rires."],
      ),
      group(
        "Schlicht",
        ["Joyeux anniversaire", "Passe une belle journée, et à bientôt."],
        ["Meilleurs vœux pour ton anniversaire", "Que cette année te réserve de bonnes surprises."],
        ["Belle journée à toi", "Santé et bonheur pour l'année qui commence."],
      ),
    ),
    several: topic(
      group(
        "Herzlich",
        ["Joyeux anniversaire à vous", "Fêtez bien cette journée ensemble. Que l'année qui vient soit belle pour vous."],
        ["C'est votre jour", "Une pensée pour vous aujourd'hui. Amusez-vous bien et profitez-en."],
        ["Bon anniversaire à vous", "Beaucoup de santé, de joie et de temps ensemble pour cette nouvelle année."],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["Meilleurs vœux pour votre anniversaire", "Passez une excellente journée et une année pleine de belles choses."],
        ["Bon anniversaire", "Avec des vœux très sincères de santé et de bonheur."],
        ["Très belle journée à vous", "Que l'année qui commence vous soit favorable, dans votre travail comme en dehors."],
      ),
    ),
  },
  es: {
    one: topic(
      group(
        "Herzlich",
        ["Muchas felicidades", "Hoy es tu día. Disfrútalo mucho y date algún capricho."],
        ["Feliz cumpleaños", "Un abrazo muy fuerte. Que este año te vaya muy bien y que no falten las risas."],
        ["Un beso enorme por tu cumpleaños", "Que no te falten la salud, la calma y la gente buena."],
      ),
      group(
        "Schlicht",
        ["Felicidades", "Que tengas un buen día y un año todavía mejor."],
        ["Feliz día", "Los mejores deseos para el año que empieza."],
        ["Que cumplas muchos más", "Salud y alegría para ti, hoy y todo el año."],
      ),
    ),
    several: topic(
      group(
        "Herzlich",
        ["Hoy es vuestro día", "Celebradlo como más os guste. Un abrazo muy fuerte."],
        ["Muchas felicidades", "Que os vaya muy bien este año y que disfrutéis de cada día."],
        ["Hoy toca celebrarlo", "Que tengáis salud, alegría y muchos ratos buenos."],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["Feliz cumpleaños", "Con los mejores deseos de salud y bienestar."],
        ["Muchas felicidades en este día", "Que sea una celebración agradable y un año lleno de satisfacciones."],
        ["Los mejores deseos", "Salud, tranquilidad y éxitos en el nuevo año."],
      ),
    ),
  },
  it: {
    one: topic(
      group(
        "Herzlich",
        ["Tanti auguri", "Oggi è il tuo giorno. Goditelo e fatti coccolare un po'."],
        ["Buon compleanno", "Un abbraccio forte. Che quest'anno ti regali tante risate e un po' di tempo per te."],
        ["Un bacione per il tuo compleanno", "Che non ti manchino salute, serenità e belle persone vicino."],
      ),
      group(
        "Schlicht",
        ["Auguri", "Buona giornata, e che l'anno che inizia sia bello."],
        ["Tanti auguri di buon compleanno", "I migliori auguri per tutto quello che hai in programma."],
        ["Buona festa", "Salute e gioia, oggi e per tutto l'anno."],
      ),
    ),
    several: topic(
      group(
        "Herzlich",
        ["Buon compleanno a voi", "Festeggiate come piace a voi. Un abbraccio forte."],
        ["Tanti auguri per la vostra festa", "Che sia per voi un anno sereno, con tanto tempo da passare insieme."],
        ["Oggi si festeggia insieme", "Che l'anno nuovo vi porti salute e tante belle giornate."],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["Buon compleanno", "Con i più cordiali auguri di salute e serenità."],
        ["Sinceri auguri", "Con l'augurio di una piacevole giornata e di un anno ricco di soddisfazioni."],
        ["Tanti cari auguri di buon compleanno", "Salute, gioia e successo per il nuovo anno."],
      ),
    ),
  },
  zh: {
    one: topic(
      group(
        "Herzlich",
        ["生日快乐", "今天你最大，吃点好的，做点喜欢的事。"],
        ["祝你生日快乐", "愿你想要的慢慢都有，想见的人常常能见。"],
        ["又长了一岁", "愿你健康平安，心情好的日子越来越多。"],
      ),
      group(
        "Schlicht",
        ["生日快乐，天天开心", "祝你身体健康，一切顺利。"],
        ["祝福送到", "愿新的一岁平平安安，顺顺当当。"],
        ["好好过生日", "祝你今天过得开心，往后事事如意。"],
      ),
    ),
    several: topic(
      group(
        "Herzlich",
        ["祝你们生日快乐", "今天一起好好庆祝，愿你们天天都这么开心。"],
        ["生日快乐", "愿你们健康平安，新的一岁有更多好时光。"],
        ["祝福送给你们", "祝你们身体健康，心想事成，热热闹闹过生日。"],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["祝您生日快乐", "愿您身体康健，笑口常开，事事顺心。"],
        ["谨祝生日快乐", "感谢您一直以来的关照。祝您平安健康，万事如意。"],
        ["恭贺生辰", "祝您福寿安康，阖家幸福。"],
      ),
    ),
  },
  "zh-Hant": {
    one: topic(
      group(
        "Herzlich",
        ["生日快樂", "今天你最大，吃點好吃的，做些喜歡的事。"],
        ["祝你生日快樂", "願你想要的慢慢都會有，想見的人常常見得到。"],
        ["又長了一歲", "願你健康平安，心情好的日子越來越多。"],
      ),
      group(
        "Schlicht",
        ["生日快樂，天天開心", "祝你身體健康，一切順利。"],
        ["祝福送到", "願新的一歲平平安安，順順利利。"],
        ["好好過生日", "祝你今天過得開心，往後事事如意。"],
      ),
    ),
    several: topic(
      group(
        "Herzlich",
        ["祝你們生日快樂", "今天一起好好慶祝，願你們天天都這麼開心。"],
        ["生日快樂", "願你們健康平安，新的一歲有更多好時光。"],
        ["祝福送給你們", "祝你們身體健康，心想事成，熱熱鬧鬧過生日。"],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["祝您生日快樂", "願您身體健康，笑口常開，事事順心。"],
        ["敬祝生日快樂", "感謝您一直以來的關照。祝您平安健康，萬事如意。"],
        ["恭賀生辰", "祝您福壽安康，闔家幸福。"],
      ),
    ),
  },
  ja: {
    one: topic(
      group(
        "Herzlich",
        ["お誕生日おめでとうございます", "おいしいものを食べて、好きなことをして、のんびり過ごしてくださいね。"],
        ["お誕生日おめでとう", "うれしいことがたくさんある一年になりますように。"],
        ["すてきな一年を", "体に気をつけて、笑顔でいられる毎日が続きますように。"],
      ),
      group(
        "Schlicht",
        ["お誕生日のお祝いに", "どうぞよい一日をお過ごしください。"],
        ["おめでとうございます", "健康で楽しい一年になりますように。"],
        ["お祝いの気持ちをこめて", "新しい一年も、よい年でありますように。"],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["お誕生日おめでとうございます", "日頃よりお世話になり、心より感謝申し上げます。ますますのご健康をお祈りいたします。"],
        ["謹んでお誕生日のお祝いを申し上げます", "この一年が、ご多幸に満ちたものとなりますようお祈り申し上げます。"],
        ["心よりお祝い申し上げます", "これからもお健やかにお過ごしになりますよう、お祈りいたします。"],
      ),
    ),
  },
  ko: {
    one: topic(
      group(
        "Herzlich",
        ["생일 축하해요", "맛있는 거 먹고, 좋아하는 거 하면서 편하게 보내요."],
        ["생일 정말 축하해요", "올 한 해 기쁜 일이 많이 생기길 바라요."],
        ["행복한 생일 보내요", "아프지 말고, 웃는 날이 더 많아지길 바라요."],
      ),
      group(
        "Schlicht",
        ["축하해요", "즐거운 하루 보내요."],
        ["생일 축하를 전해요", "건강하고 좋은 한 해 보내요."],
        ["좋은 하루 보내요", "새로운 한 해도 잘 풀리길 바라요."],
      ),
    ),
    formal: topic(
      group(
        "Höflich",
        ["생일을 진심으로 축하드립니다", "늘 보내 주시는 관심에 감사드립니다. 건강하시고 하시는 일 모두 잘되시길 바랍니다."],
        // For older people: 생신.
        ["생신을 진심으로 축하드립니다", "언제나 건강하시고 평안하시길 바랍니다."],
        ["축하드립니다", "기쁨이 가득한 하루 보내시길 바랍니다."],
      ),
    ),
  },
};
