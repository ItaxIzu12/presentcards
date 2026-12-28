import type { Language } from "./languages";
import type { Form, OccasionKind, Wording } from "./occasion-cards";

// Standard texts and envelopes in the languages besides German and English.
// The recipients' page loads this file, the templates are in
// occasion-texts-asia.ts and birthday-texts-world.ts. Written for each
// language, not translated word by word. Nobody who grew up with one of them
// has read them yet, see "unchecked" in language-names.ts.
//
// They avoid what would need a guess about the recipient: no adjective that
// depends on gender, no "you" where Japanese and Korean leave it out. The
// respectful forms in Spanish and Italian address nobody, because "usted"
// and "Lei" would be wrong for two people.

type Words = Partial<Record<Form, Partial<Wording>>> & { one: Wording };
export type WorldKind = "birthday" | OccasionKind;

export const worldWords: Partial<Record<Language, Partial<Record<WorldKind, Words>>>> = {
  fr: {
    birthday: {
      one: {
        envelope: "Une carte d'anniversaire pour",
        headline: "Joyeux anniversaire",
        message: "Passe une très belle journée. Que cette nouvelle année t'apporte la santé, de la joie et de bons moments.",
        closing: "Affectueusement",
      },
      several: {
        message: "Passez une très belle journée. Que cette nouvelle année vous apporte la santé, de la joie et de bons moments.",
      },
      formal: {
        headline: "Très bon anniversaire",
        message: "Que cette nouvelle année vous apporte la santé, de la joie et de belles réussites. Excellente journée à vous.",
        closing: "Bien cordialement",
      },
    },
  },
  es: {
    birthday: {
      one: {
        envelope: "Una tarjeta de cumpleaños para",
        headline: "Feliz cumpleaños",
        message: "Pásalo muy bien hoy. Que este nuevo año te traiga salud, alegría y muchos buenos momentos.",
        closing: "Con cariño",
      },
      several: {
        message: "Pasadlo muy bien hoy. Que este nuevo año os traiga salud, alegría y muchos buenos momentos.",
      },
      formal: {
        headline: "Muchas felicidades",
        message: "Con los mejores deseos de salud y alegría para el nuevo año de vida.",
        closing: "Un cordial saludo",
      },
    },
  },
  it: {
    birthday: {
      one: {
        envelope: "Un biglietto di compleanno per",
        headline: "Buon compleanno",
        message: "Passa una bellissima giornata. Che il nuovo anno ti porti salute, gioia e tanti bei momenti.",
        closing: "Con affetto",
      },
      several: {
        message: "Passate una bellissima giornata. Che il nuovo anno vi porti salute, gioia e tanti bei momenti.",
      },
      formal: {
        headline: "I migliori auguri di buon compleanno",
        message: "Con l'augurio di una splendida giornata e di un anno ricco di salute e serenità.",
        closing: "Cordiali saluti",
      },
    },
  },
  zh: {
    birthday: {
      one: {
        envelope: "生日贺卡，送给",
        headline: "生日快乐",
        message: "愿你新的一岁身体健康，平安喜乐，每天都有让你开心的事。",
        closing: "祝好",
      },
      several: { message: "愿你们新的一岁身体健康，平安喜乐，每天都有让你们开心的事。" },
      formal: { headline: "祝您生日快乐", message: "愿您身体健康，平安顺心，往后的每一天都舒心自在。", closing: "谨祝安康" },
    },
    // 春节. Read from New Year's Eve to the third day, so no "today".
    chunjie: {
      one: {
        envelope: "新春贺卡，送给",
        headline: "新年快乐",
        message: "愿你新的一年身体健康，平安喜乐，万事顺意。",
        closing: "祝好",
      },
      several: { message: "愿你们新的一年身体健康，平安喜乐，万事顺意。" },
      formal: { message: "愿您新的一年身体健康，平安喜乐，万事顺意。" },
    },
    silvester: {
      one: { envelope: "新年贺卡，送给", headline: "新年快乐", message: "愿你在新的一年里平安健康，诸事顺心。", closing: "祝好" },
      several: { message: "愿你们在新的一年里平安健康，诸事顺心。" },
      formal: { message: "愿您在新的一年里平安健康，诸事顺心。", closing: "谨祝安康" },
    },
    milestone: {
      one: { envelope: "一份祝贺，送给", headline: "恭喜", message: "真为你高兴。愿你接下来的路走得顺顺利利。", closing: "祝好" },
      several: { message: "真为你们高兴。愿你们接下来的路走得顺顺利利。" },
      formal: { headline: "衷心祝贺", message: "真为您高兴。愿您今后一切顺利，平安如意。", closing: "谨祝安康" },
    },
    custom: {
      one: { envelope: "一张卡片，送给", headline: "一份心意", message: "今天心里惦记着你。愿你一切安好。", closing: "祝好" },
      several: { message: "今天心里惦记着你们。愿你们一切安好。" },
      formal: { headline: "谨致问候", message: "谨以此卡向您问好，愿您一切安好。", closing: "谨祝安康" },
    },
  },
  "zh-Hant": {
    birthday: {
      one: {
        envelope: "生日卡片，送給",
        headline: "生日快樂",
        message: "願你新的一歲身體健康，平安喜樂，每天都有讓你開心的事。",
        closing: "祝一切都好",
      },
      several: { message: "願你們新的一歲身體健康，平安喜樂，每天都有讓你們開心的事。" },
      formal: { headline: "祝您生日快樂", message: "願您身體健康，平安順心，往後的每一天都舒心自在。", closing: "敬祝安康" },
    },
    chunjie: {
      one: {
        envelope: "新春賀卡，送給",
        headline: "新年快樂",
        message: "願你新的一年身體健康，平安喜樂，萬事如意。",
        closing: "祝一切都好",
      },
      several: { message: "願你們新的一年身體健康，平安喜樂，萬事如意。" },
      formal: { message: "願您新的一年身體健康，平安喜樂，萬事如意。", closing: "敬祝安康" },
    },
    silvester: {
      one: { envelope: "新年賀卡，送給", headline: "新年快樂", message: "願你在新的一年裡平安健康，事事順心。", closing: "祝一切都好" },
      several: { message: "願你們在新的一年裡平安健康，事事順心。" },
      formal: { message: "願您在新的一年裡平安健康，事事順心。", closing: "敬祝安康" },
    },
    milestone: {
      one: { envelope: "一份祝賀，送給", headline: "恭喜", message: "真為你高興。願你接下來的路走得順順利利。", closing: "祝一切都好" },
      several: { message: "真為你們高興。願你們接下來的路走得順順利利。" },
      formal: { headline: "衷心祝賀", message: "真為您高興。願您今後一切順利，平安如意。", closing: "敬祝安康" },
    },
    custom: {
      one: { envelope: "一張卡片，送給", headline: "一份心意", message: "今天心裡惦記著你。願你一切安好。", closing: "祝一切都好" },
      several: { message: "今天心裡惦記著你們。願你們一切安好。" },
      formal: { headline: "謹致問候", message: "謹以此卡向您問好，願您一切安好。", closing: "敬祝安康" },
    },
  },
  ja: {
    birthday: {
      one: {
        envelope: "お誕生日カード",
        headline: "お誕生日おめでとうございます",
        message: "笑顔の多い一年になりますように。今日はゆっくり、すてきな一日を過ごしてください。",
        closing: "心をこめて",
      },
      formal: {
        headline: "お誕生日を心よりお祝い申し上げます",
        message: "新しい一年が、健やかで実り多いものとなりますようお祈りいたします。",
        closing: "感謝をこめて",
      },
    },
    // Sent on 31 December: "よいお年を" is said before the turn of the year,
    // "あけましておめでとう" only after it.
    silvester: {
      one: {
        envelope: "年末のごあいさつ",
        headline: "よいお年をお迎えください",
        message: "今年もありがとうございました。新しい年が、穏やかで明るい一年になりますように。",
        closing: "心をこめて",
      },
      formal: {
        headline: "どうぞよいお年をお迎えください",
        message: "本年も大変お世話になりました。新しい年のご健康とご多幸をお祈り申し上げます。",
        closing: "感謝をこめて",
      },
    },
    milestone: {
      one: {
        envelope: "お祝いのカード",
        headline: "おめでとうございます",
        message: "とてもうれしく思っています。これからの日々が、実り多いものになりますように。",
        closing: "心をこめて",
      },
      formal: {
        headline: "心よりお祝い申し上げます",
        message: "今後のご健康とますますのご多幸をお祈り申し上げます。",
        closing: "敬意をこめて",
      },
    },
    custom: {
      one: {
        envelope: "カードが届いています",
        // Not 思いを寄せる, which also means being in love.
        headline: "気持ちを届けます",
        message: "今日という日に、気持ちをこめてカードを送ります。どうぞ体を大切にしてください。",
        closing: "心をこめて",
      },
      formal: {
        headline: "ごあいさつ申し上げます",
        message: "今日という日に、ごあいさつをお送りいたします。どうぞご自愛ください。",
      },
    },
  },
  ko: {
    birthday: {
      one: {
        envelope: "생일 카드",
        headline: "생일 축하해요",
        message: "건강하고 웃을 일이 많은 한 해가 되길 바라요. 오늘 하루도 즐겁게 보내요.",
        closing: "마음을 담아",
      },
      formal: {
        // Neither 생일 nor 생신: which one is right depends on the age.
        envelope: "축하 카드",
        headline: "진심으로 축하드립니다",
        message: "늘 건강하시고 뜻하시는 일 모두 이루시길 바랍니다. 오늘 하루 즐겁게 보내십시오.",
        closing: "감사한 마음을 담아",
      },
    },
    silvester: {
      one: {
        envelope: "새해 카드",
        headline: "새해 복 많이 받으세요",
        message: "새해에는 건강하고 좋은 일이 많이 생기길 바라요.",
        closing: "마음을 담아",
      },
      formal: {
        message: "새해에도 늘 건강하시고 하시는 일 모두 잘되시길 바랍니다.",
        closing: "감사한 마음을 담아",
      },
    },
    milestone: {
      one: {
        envelope: "축하 카드",
        headline: "축하해요",
        message: "정말 기뻐요. 앞으로도 좋은 일이 가득하길 바라요.",
        closing: "마음을 담아",
      },
      formal: {
        headline: "진심으로 축하드립니다",
        message: "앞으로도 늘 건강하시고 좋은 일만 가득하시길 바랍니다.",
        closing: "감사한 마음을 담아",
      },
    },
    custom: {
      one: {
        envelope: "카드가 도착했어요",
        headline: "마음을 전해요",
        message: "오늘 마음으로 함께하고 있어요. 늘 평안하길 바라요.",
        closing: "마음을 담아",
      },
      formal: {
        envelope: "카드가 도착했습니다",
        headline: "마음을 전합니다",
        message: "오늘 마음으로 함께하고 있습니다. 늘 평안하시길 바랍니다.",
      },
    },
  },
};

export function worldWordsOf(kind: WorldKind, language: Language, form: Form): Wording | undefined {
  const words = worldWords[language]?.[kind];
  return words && { ...words.one, ...words[form] };
}
