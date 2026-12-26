// Valentine's Day and Chinese New Year, every form of address in one place.
// Same rules as in occasion-texts.ts: plain and personal, no invented
// memories, no exclamation marks.
//
// The Chinese texts are ordinary New Year's wishes and nobody who grew up
// with the language has read them yet. "unchecked" says so in the editor.
import { set, type TextSet } from "./occasion-texts";
import type { Form, Language, OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

type Forms = Partial<Record<Form, TextSet>>;
export const unchecked: Language[] = ["zh"];

const valentineDe: Forms = {
  one: set(
    "Valentinstag",
    ["Alles Liebe", "Ich liebe dich", "Von Herzen", "Hab dich lieb"],
    // First, because it stands on a new card before anyone has chosen.
    group(
      "Herzlich",
      ["Alles Liebe zum Valentinstag", "Heute einmal schwarz auf weiß: Du bist mir wichtig."],
      ["Für dich", "Ich denke heute an dich. Hab einen richtig schönen Tag."],
      ["Eine Karte nur für dich", "Einfach, weil ich an dich gedacht habe und dir das sagen wollte."],
    ),
    group(
      "Partnerschaft",
      ["Für dich", "Mit dir ist auch ein ganz gewöhnlicher Abend ein guter Abend. Ich liebe dich."],
      ["Schön, dass wir uns haben", "Ich brauche keinen Feiertag, um es zu wissen. Aber heute sage ich es dir gern noch einmal: Ich liebe dich."],
      ["Du und ich", "Ich wollte dir etwas Kluges schreiben. Übrig geblieben ist der einfachste Satz: Ich bin gern mit dir zusammen."],
    ),
    group(
      "Ehe",
      ["Immer noch du", "Ich würde wieder Ja sagen, ohne eine Sekunde zu überlegen."],
      ["Auf uns", "Zwischen Einkaufsliste und Terminen sage ich es dir zu selten: Ich bin glücklich, mit dir verheiratet zu sein."],
      ["Für dich, mein Herz", "Danke für alles, was du jeden Tag für uns tust. Ich sehe es, auch wenn ich es nicht immer sage."],
    ),
    group(
      "Fernbeziehung",
      ["Bis bald", "Heute wäre ich gern bei dir. Bis es so weit ist, schicke ich dir diese Karte und eine lange Umarmung."],
      ["Nah bei dir", "Zwischen uns liegen viele Kilometer. In meinem Kopf sind es genau null."],
      ["Ich freue mich auf dich", "Ich zähle die Tage, bis wir uns wiedersehen. Pass bis dahin gut auf dich auf."],
    ),
    group(
      "Frisch verliebt",
      ["Ich denke oft an dich", "Eigentlich ständig. Ich dachte, das solltest du wissen."],
      ["Eine kleine Karte für dich", "Ich bin gern in deiner Nähe und würde dich gern öfter sehen. Hast du Lust, bald etwas mit mir zu unternehmen?"],
      ["Du bringst mich zum Lächeln", "Meistens schon, wenn dein Name auf dem Handy steht. Hab einen schönen Valentinstag."],
    ),
    group(
      "Enge Freunde",
      ["Valentinstag ist auch für Freunde da", "Du gehörst zu den Menschen, auf die ich mich immer verlassen kann. Danke dafür."],
      ["Weil ich dich mag", "Ganz ohne Rosen, nur diese Karte. Schön, dass wir befreundet sind."],
      ["Hab dich lieb", "Mach dir heute einen schönen Tag und iss etwas Süßes. Wir hören uns."],
    ),
  ),
  several: set(
    "Valentinstag",
    ["Hab euch lieb", "Alles Liebe", "Bis bald"],
    group(
      "Herzlich",
      ["Für euch zum Valentinstag", "Ich denke heute an euch und schicke euch eine dicke Umarmung."],
      ["Schön, dass es euch gibt", "Ihr seid mir wichtig. Das wollte ich euch heute einmal schreiben."],
      ["Alles Liebe für euch", "Macht euch einen schönen Tag und gönnt euch etwas Gutes."],
    ),
  ),
  oneWe: set(
    "Valentinstag",
    ["Wir haben dich lieb", "Alles Liebe", "Bis bald"],
    group(
      "Herzlich",
      ["Für dich zum Valentinstag", "Wir denken heute an dich und schicken dir eine dicke Umarmung."],
      ["Schön, dass es dich gibt", "Du bist uns wichtig. Das wollten wir dir heute einmal schreiben."],
      ["Alles Liebe von uns", "Mach dir einen schönen Tag und gönn dir etwas Gutes."],
    ),
  ),
  severalWe: set(
    "Valentinstag",
    ["Wir haben euch lieb", "Alles Liebe", "Bis bald"],
    group(
      "Herzlich",
      ["Für euch zum Valentinstag", "Wir denken heute an euch und schicken euch eine dicke Umarmung."],
      ["Schön, dass es euch gibt", "Ihr seid uns wichtig. Das wollten wir euch heute einmal schreiben."],
      ["Alles Liebe von uns", "Habt einen schönen Tag zusammen. Wir freuen uns auf das nächste Treffen mit euch."],
    ),
  ),
};

const valentineEn: Forms = {
  one: set(
    "Valentine's Day",
    ["Lots of love", "I love you", "All my love", "See you soon"],
    group(
      "Warm",
      ["Happy Valentine's Day", "Here it is in writing: you matter to me."],
      ["For you", "Thinking of you today. I hope it's a lovely one."],
      ["A card just for you", "Simply because you were on my mind and I wanted to say so."],
    ),
    group(
      "Partner",
      ["For you", "Even an ordinary evening is a good one with you. I love you."],
      ["Glad it's you", "I don't need a special day to know it, but I'm happy to say it again today. I love you."],
      ["You and me", "I tried to write something clever. What's left is the simple version: I like being with you."],
    ),
    group(
      "Husband or wife",
      ["Still you", "I'd say yes again without thinking twice."],
      ["To us", "Between the shopping list and the calendar I don't say it often enough: I'm happy to be married to you."],
      ["For you, my love", "Thank you for everything you do for us every day. I do notice, even when I forget to say so."],
    ),
    group(
      "Long distance",
      ["See you soon", "I'd love to be with you today. Until then, here's a card and a very long hug."],
      ["Close to you", "There are a lot of miles between us. In my head there are none."],
      ["Can't wait to see you", "I'm counting the days until we see each other again. Take good care of yourself until then."],
    ),
    group(
      "New love",
      ["I think about you a lot", "All the time, actually. I thought you should know."],
      ["A small card for you", "I like being around you and I'd love to see you more often. Would you like to do something together soon?"],
      ["You make me smile", "Usually as soon as your name shows up on my phone. Happy Valentine's Day."],
    ),
    group(
      "Close friends",
      ["Valentine's Day is for friends too", "You're one of the people I can always count on. Thank you for that."],
      ["Because I like you", "No roses, just this card. I'm glad we're friends."],
      ["Lots of love", "Have a lovely day and eat something sweet. Talk soon."],
    ),
  ),
  oneWe: set(
    "Valentine's Day",
    ["Lots of love", "With love", "See you soon"],
    group(
      "Warm",
      ["Happy Valentine's Day from us", "We're thinking of you today and sending you a big hug."],
      ["Glad you're in our lives", "You matter to us. We wanted to tell you that today."],
      ["Love from all of us", "Have a lovely day and treat yourself to something nice."],
    ),
  ),
};

const springDe: Forms = {
  one: set(
    "Chinesisches Neujahr",
    ["Alles Gute", "Von Herzen", "Bis bald"],
    group(
      "Familie",
      ["Alles Gute zum chinesischen Neujahr", "Bleib gesund im neuen Jahr. Und ganz viele Abende mit der Familie an einem vollen Tisch wünsche ich dir."],
      ["Frohes Neujahrsfest", "Ich denke heute an dich und hoffe, du feierst mit Menschen, die dir lieb sind."],
      ["Ein gutes neues Jahr für dich", "Gesundheit, Ruhe und Glück für dich und die ganze Familie. Lasst es euch schmecken."],
    ),
    group(
      "Freunde",
      ["Xīnnián kuàilè", "Ein frohes neues Jahr. Feier schön, iss viel und komm gut hinein."],
      ["Auf ein gutes Jahr", "Viel Glück, wenig Stress und immer genug zu essen. Hab schöne Festtage."],
      ["Schöne Festtage", "Genieß die Tage mit deiner Familie. Ich freue mich, wenn du mir davon erzählst."],
    ),
    group(
      "Kollegial",
      ["Die besten Wünsche zum Neujahrsfest", "Danke für die gute Zusammenarbeit. Hab erholsame Feiertage und einen guten Start ins neue Jahr."],
      ["Ein erfolgreiches neues Jahr", "Gesundheit, Erfolg und Freude an allem, was du dir vorgenommen hast."],
      ["Frohes Frühlingsfest", "Genieß die freien Tage. Alles andere hat bis danach Zeit."],
    ),
  ),
  several: set(
    "Chinesisches Neujahr",
    ["Alles Gute", "Von Herzen", "Bis bald"],
    group(
      "Herzlich",
      ["Frohes Neujahrsfest für euch", "Gesundheit, Glück und viele gemeinsame Essen im neuen Jahr. Ich denke an euch."],
      ["Alles Gute zum chinesischen Neujahr", "Feiert schön und lasst es euch schmecken. Ich freue mich, wenn ihr mir davon erzählt."],
      ["Schöne Festtage", "Genießt die Zeit miteinander und kommt gut ins neue Jahr."],
    ),
  ),
  formal: set(
    "Chinesisches Neujahr",
    ["Mit herzlichen Grüßen", "Mit besten Wünschen", "Alles Gute"],
    group(
      "Höflich",
      ["Die besten Wünsche zum chinesischen Neujahr", "Für das neue Jahr wünsche ich Ihnen und Ihrer Familie Gesundheit, Glück und Erfolg."],
      ["Ein gutes neues Jahr", "Vielen Dank für die gute Zusammenarbeit. Ich freue mich darauf, sie mit Ihnen fortzusetzen."],
      ["Frohes Frühlingsfest", "Haben Sie schöne Festtage im Kreis Ihrer Familie. Ich melde mich danach bei Ihnen."],
    ),
  ),
  oneWe: set(
    "Chinesisches Neujahr",
    ["Alles Gute von uns", "Von Herzen", "Bis bald"],
    group(
      "Herzlich",
      ["Frohes Neujahrsfest von uns", "Gesundheit, Glück und viele gute Essen im neuen Jahr. Wir denken an dich."],
      ["Alles Gute zum chinesischen Neujahr", "Feier schön und lass es dir schmecken. Wir freuen uns, wenn du uns davon erzählst."],
      ["Ein gutes neues Jahr", "Komm gut hinein und bleib gesund. Alles Liebe von uns allen für dich."],
    ),
  ),
  severalWe: set(
    "Chinesisches Neujahr",
    ["Alles Gute von uns", "Von Herzen", "Bis bald"],
    group(
      "Herzlich",
      ["Frohes Neujahrsfest von uns", "Gesundheit, Glück und viele gemeinsame Essen im neuen Jahr. Wir denken an euch."],
      ["Alles Gute zum chinesischen Neujahr", "Feiert schön und lasst es euch schmecken. Wir freuen uns, wenn ihr uns davon erzählt."],
      ["Ein gutes neues Jahr für euch", "Kommt gut hinein und bleibt gesund. Alles Liebe von uns allen."],
    ),
  ),
  formalWe: set(
    "Chinesisches Neujahr",
    ["Mit herzlichen Grüßen", "Mit besten Wünschen", "Alles Gute"],
    group(
      "Höflich",
      ["Die besten Wünsche zum chinesischen Neujahr", "Für das neue Jahr wünschen wir Ihnen und Ihrer Familie Gesundheit, Glück und Erfolg."],
      ["Ein gutes neues Jahr", "Vielen Dank für die gute Zusammenarbeit. Wir freuen uns darauf, sie mit Ihnen fortzusetzen."],
      ["Frohes Frühlingsfest", "Haben Sie schöne Festtage im Kreis Ihrer Familie. Wir melden uns danach bei Ihnen."],
    ),
  ),
};

const springEn: Forms = {
  one: set(
    "Chinese New Year",
    ["Best wishes", "With love", "See you soon"],
    group(
      "Family",
      ["Happy Chinese New Year", "Good health, some peace and a full table for you and the family this year."],
      ["Thinking of you at New Year", "I hope you're celebrating with the people you love and eating far too well."],
      ["A good new year to you", "May it bring you health and plenty of time together."],
    ),
    group(
      "Friends",
      ["Xīnnián kuàilè", "Happy New Year. Eat well, celebrate well and have a great start."],
      ["To a good year", "Lots of luck, little stress and always enough to eat. Enjoy the festival."],
      ["Enjoy the holidays", "Have a lovely time with your family. I'd love to hear all about it."],
    ),
    group(
      "Work",
      ["Best wishes for the New Year", "Thank you for being so good to work with. Have a restful holiday and a good start to the year."],
      ["A successful new year", "Health, success and joy in everything you have planned."],
      ["Happy Spring Festival", "Enjoy the time off. Everything else can wait until you're back."],
    ),
  ),
  oneWe: set(
    "Chinese New Year",
    ["Best wishes from us", "With love", "See you soon"],
    group(
      "Warm",
      ["Happy Chinese New Year from us", "Good health, good luck and lots of good food this year. We're thinking of you."],
      ["A good new year from all of us", "Celebrate well and stay healthy. We'd love to hear all about it."],
      ["Our best wishes for the New Year", "Thank you for everything last year. We're looking forward to the next one with you."],
    ),
  ),
};

/** Chinese leaves out "I" and "we" here, so one sender and several read the same. */
const springZh: Forms = {
  one: set(
    "春节",
    ["祝好", "新年好", "年后见"],
    group(
      "家人",
      ["新年快乐", "愿你新的一年身体健康，平平安安，一家人常常团圆。"],
      ["春节快乐", "过年了，好好吃饭，好好休息。新的一年，万事顺意。"],
      ["给你拜年", "祝你和家人岁岁平安，日子越过越红火。"],
    ),
    group(
      "朋友",
      ["新春快乐", "愿你新的一年少些忙碌，多些开心。有空一起吃饭。"],
      ["新年好", "祝你心想事成，吃得好，睡得香。"],
      ["过年好", "愿你想做的事都能做成，想见的人都能见到。"],
    ),
    group(
      "同事",
      ["恭贺新春", "感谢这一年的合作。祝你假期愉快，新年工作顺利。"],
      ["新春大吉", "祝你身体健康，事业顺利，阖家幸福。"],
      ["新年顺利", "好好享受假期，工作的事年后再说。"],
    ),
  ),
  several: set(
    "春节",
    ["祝好", "新年好", "年后见"],
    group(
      "家人和朋友",
      ["祝你们新年快乐", "愿你们全家身体健康，和和美美，年年团圆。"],
      ["春节快乐", "愿你们一家人热热闹闹过年，平平安安过好每一天。"],
      ["给你们拜年", "祝你们新的一年万事如意，笑口常开。"],
    ),
  ),
  formal: set(
    "春节",
    ["祝好", "谨祝安康", "新春愉快"],
    group(
      "长辈",
      ["给您拜年", "祝您新春快乐，福寿安康，事事顺心。"],
      ["新年好", "感谢您一直以来的关照。祝您新的一年身体健康，万事如意。"],
      ["恭贺新春", "祝您和家人节日愉快，平安喜乐。"],
    ),
    group(
      "工作",
      ["新春大吉", "感谢您的信任与支持。祝您新的一年事业顺利，阖家安康。"],
      ["恭祝新年", "愿新的一年与您合作愉快，诸事顺遂。"],
      ["谨祝新春愉快", "祝您假期愉快，新年一切顺利。"],
    ),
  ),
};

export const worldTexts: Partial<Record<OccasionKind, Partial<Record<Language, Forms>>>> = {
  valentine: { de: valentineDe, en: valentineEn },
  chunjie: { de: springDe, en: springEn, zh: springZh },
};
