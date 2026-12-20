// Text library: occasions → tones → exactly three variants each.
// Written in plain, personal German: concrete moments instead of stock
// phrases, "ich" and "du", no exclamation marks except where someone
// would really say them. Headline ≤ 90 characters, message ≤ 1200.

type Text = { headline: string; message: string };
type Pair = [string, string];
export type Group = { tone: string; texts: Text[] };
export type Occasion = { name: string; groups: Group[] };

function group(tone: string, ...variants: [Pair, Pair, Pair]): Group {
  return {
    tone,
    texts: variants.map(([headline, message]) => ({ headline, message })),
  };
}

export const wishes: Group[] = [
  group(
    "Elegant",
    [
      "Zum Geburtstag alles Gute",
      "Ich wünsche dir ein Jahr, in dem du deine Zeit so verbringst, wie es dir guttut, und Menschen um dich hast, die sich mitfreuen, wenn du etwas Eigenes wagst.",
    ],
    [
      "Für dein neues Lebensjahr",
      "Ich wünsche dir Begegnungen, die dich neugierig machen, und Gespräche, die noch lange in dir nachklingen. Auf eines davon mit dir freue ich mich schon.",
    ],
    [
      "Auf dich und dieses Jahr",
      "Ich wünsche dir Abende, an denen du das Licht erst spät einschaltest, weil das Gespräch so gut ist, und Morgen, an denen dich nichts drängt. Heute stoße ich in Gedanken auf dich an.",
    ],
  ),
  group(
    "Herzlich",
    [
      "Schön, dass es dich gibt",
      "Ich sag es dir viel zu selten, aber ich bin wirklich gern mit dir zusammen. Heute sollst du merken, wie viel du den Menschen um dich herum bedeutest, mir ganz besonders.",
    ],
    [
      "Von Herzen alles Liebe",
      "Wenn du im nächsten Jahr etwas zu feiern hast, feiere ich gern mit dir. Und wenn du an einem ganz gewöhnlichen Dienstag jemanden zum Reden brauchst, bin ich genauso gern da.",
    ],
    [
      "Alles Liebe zu deinem Tag",
      "Ich habe heute Morgen an dich gedacht und musste lächeln. Ich hoffe, dein Tag ist voller Menschen, die dich genauso gern haben wie ich.",
    ],
  ),
  group(
    "Freundschaft",
    [
      "Auf unsere Freundschaft",
      "Ich mag es, dass wir nach Wochen einfach da weiterreden können, wo wir aufgehört haben. Trotzdem wünsche ich mir für dieses Jahr, dass die Abstände ein bisschen kürzer werden.",
    ],
    [
      "Zu deinem Geburtstag",
      "Bei dir kann ich auch mal sagen, dass es mir gerade nicht gut geht. Du hörst zu und lässt mir Zeit. Ich hoffe, du weißt, dass du das bei mir genauso kannst.",
    ],
    [
      "Für meine liebste Gesellschaft",
      "Mit dir sind sogar Umzugskartons und verspätete Züge irgendwie lustig. Ich wünsche dir ein Jahr, das dir genauso viel zurückgibt, wie du anderen schenkst.",
    ],
  ),
  group(
    "Familie",
    [
      "Zum Geburtstag eine Umarmung",
      "Wenn ich an unsere schönsten Stunden denke, sitzen wir meistens noch am Tisch, obwohl längst alle fertig sind. Ich wünsche uns dieses Jahr ganz viele solcher Abende.",
    ],
    [
      "Heute denke ich an dich",
      "Ich bin froh, dass du zu meiner Familie gehörst. Für dein neues Lebensjahr wünsche ich dir vor allem Zeit für das, was du selbst schon lange machen möchtest. Erzähl mir beim nächsten Mal davon.",
    ],
    [
      "Für dich, von uns allen",
      "Du bist bei uns die, die an alle Geburtstage denkt. Heute drehen wir den Spieß um: Lehn dich zurück, lass dich feiern und überlass das Aufräumen ausnahmsweise den anderen.",
    ],
  ),
  group(
    "Romantisch",
    [
      "Für dich, mein Herz",
      "Manchmal passiert mir mitten am Tag etwas ganz Kleines, und mein erster Gedanke ist, dass ich es dir erzählen will.\n\nIch liebe dich.",
    ],
    [
      "Alles Gute, mein Schatz",
      "Ich liebe es, wenn du von etwas erzählst, das dich begeistert. Dann leuchten deine Augen und ich könnte dir ewig zuhören. Ich bin gespannt, wofür du dich in diesem Jahr begeistern wirst.",
    ],
    [
      "Noch ein Jahr an deiner Seite",
      "Ich kenne inzwischen, wie du deinen Kaffee trinkst, wann du leise wirst und worüber du am lautesten lachst. Und trotzdem überraschst du mich immer noch. Alles Gute, mein Liebling.",
    ],
  ),
  group(
    "Humorvoll",
    [
      "Auf ein langes Frühstück",
      "Ich wünsche dir einen Geburtstag, an dem das Frühstück so lange dauert, dass man direkt zum Kuchen übergehen kann. Falls du dabei Gesellschaft brauchst: Ich hätte Zeit.",
    ],
    [
      "Herzlichen Glückwunsch",
      "Mit dir gehe ich am liebsten „nur kurz“ einen Kaffee trinken. Drei Stunden später stehen wir dann noch eine halbe Stunde vor der Tür und reden weiter. Wann machen wir das wieder?",
    ],
    [
      "Ein Jahr weiser",
      "Man sagt, mit jedem Jahr wird man weiser. Bei dir merkt man davon zum Glück wenig, du bist immer noch für jeden Unsinn zu haben. Bleib genau so.",
    ],
  ),
  group(
    "Runder Geburtstag",
    [
      "Auf dieses besondere Jahr",
      "Ein runder Geburtstag ist ein guter Moment, kurz stehen zu bleiben und zu sehen, was du alles schon geschafft hast. Ich sehe eine ganze Menge, und ich bin stolz, dich zu kennen.",
    ],
    [
      "Zu deinem großen Tag",
      "Ich wünsche dir für dieses neue Jahrzehnt genau die richtige Mischung aus Vertrautem und Neuem. Und für heute einen Abend, an dem alle da sind, die dir wichtig sind.",
    ],
    [
      "Auf die nächsten zehn Jahre",
      "Die letzten zehn Jahre hast du so vieles bewegt, dass ich kaum mitgekommen bin. Für die nächsten zehn wünsche ich dir dieselbe Neugier und ein bisschen mehr Zeit zum Durchatmen.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Alles Gute zum Geburtstag",
      "Mit dir im Team zu arbeiten, macht auch die vollen Wochen leichter. Ich wünsche dir einen Tag ohne Termine und ein Jahr mit vielen Erfolgen, die du richtig feiern kannst.",
    ],
    [
      "Herzlichen Glückwunsch von uns",
      "Danke, dass du immer eine Antwort hast, wenn wir festhängen, und meistens auch noch einen Keks. Heute bist du dran, dich verwöhnen zu lassen.",
    ],
    [
      "Für einen schönen Tag",
      "Ich wünsche dir heute vor allem eins: dass dein Postfach still bleibt und du den Tag mit Menschen verbringst, die dir guttun. Alles Gute für dein neues Jahr.",
    ],
  ),
];

export const occasions: Occasion[] = [
  { name: "Geburtstag", groups: wishes },
  {
    name: "Weihnachten",
    groups: [
      group(
        "Herzlich",
        [
          "Frohe Weihnachten",
          "Ich wünsche dir ein paar Tage, an denen die Uhr ruhig mal stehen bleiben darf und niemand etwas von dir will.",
        ],
        [
          "Ein Weihnachtsgruß für dich",
          "Ich denke gerade an dich und hoffe, du hast es warm, etwas Gutes auf dem Teller und jemanden zum Lachen neben dir.",
        ],
        [
          "Zum Fest an dich gedacht",
          "Wenn bei dir heute Abend die Kerzen brennen, stell dir vor, dass ich kurz mit am Tisch sitze. Ich wünsche dir ruhige Feiertage und einen guten Übergang ins neue Jahr.",
        ],
      ),
      group(
        "Familie",
        [
          "Weihnachten mit euch",
          "Am meisten freue ich mich an Weihnachten darauf, dass wir alle an einem Tisch sitzen und dieselben Geschichten erzählen wie jedes Jahr.",
        ],
        [
          "Auch aus der Ferne",
          "Dieses Weihnachten fehlt mir unser gemeinsames Frühstück. Ich schicke dir eine feste Umarmung und freue mich auf den nächsten Morgen, an dem wir wieder zusammen am Tisch sitzen.",
        ],
        [
          "Frohe Weihnachten, ihr Lieben",
          "Bei uns riecht es schon nach Zimt, und irgendwer hat wieder die Hälfte der Plätzchen vor dem Fest gegessen. Ich wünsche euch Tage voller Ruhe, gutem Essen und langen Gesprächen.",
        ],
      ),
      group(
        "Elegant",
        [
          "Besinnliche Feiertage",
          "Ich wünsche dir zum Fest stille Stunden, warmes Licht und Menschen, mit denen du gern zusammen bist. Danke für alles, was du dieses Jahr geteilt hast.",
        ],
        [
          "Zu Weihnachten alles Gute",
          "Am Ende eines Jahres merke ich, wem ich am meisten verdanke. Du gehörst dazu. Ich wünsche dir ein friedliches Fest und einen leichten Start ins neue Jahr.",
        ],
        [
          "Ein Licht für dich",
          "Ich zünde heute Abend eine Kerze für die Menschen an, die mir dieses Jahr wichtig waren. Eine davon brennt für dich. Frohe Weihnachten.",
        ],
      ),
    ],
  },
  {
    name: "Neujahr",
    groups: [
      group(
        "Herzlich",
        [
          "Frohes neues Jahr",
          "Ich wünsche dir ein Jahr, in dem du oft Zeit für das findest, was dir im Alltag fehlt. Ein paar dieser Stunden würde ich sehr gern mit dir verbringen.",
        ],
        [
          "Auf das neue Jahr",
          "Ich weiß nicht, was das Jahr uns bringt. Aber ich weiß, dass ich mich darauf freue, dir davon zu erzählen und zu hören, wie es dir geht.",
        ],
        [
          "Alles Gute für dein Jahr",
          "Ich wünsche dir zwölf Monate, in denen du öfter tust, worauf du Lust hast, und seltener, was nur erledigt werden muss. Auf ein gutes Jahr für dich.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Mein guter Vorsatz",
          "Dieses Jahr möchte ich öfter mit dir essen gehen. Endlich mal ein Vorsatz, den ich bestimmt einhalte.",
        ],
        [
          "Auf uns",
          "Ich wünsche dir zwölf Monate mit mehr freien Wochenenden als guten Vorsätzen. Für das erste freie Wochenende hätte ich schon eine Idee.",
        ],
        [
          "Neues Jahr, alte Freundschaft",
          "Ich habe mir vorgenommen, dieses Jahr pünktlicher zu sein. Falls das bis Februar hält, lade ich dich zum Essen ein. Falls nicht, auch.",
        ],
      ),
    ],
  },
  {
    name: "Mondneujahr",
    groups: [
      group(
        "Herzlich",
        [
          "Alles Gute zum Mondneujahr",
          "Zum neuen Jahr wünsche ich dir und den Menschen, die dir nahestehen, Gesundheit und viele Gelegenheiten, miteinander zu feiern.",
        ],
        [
          "Ein glückliches neues Jahr",
          "Ich wünsche dir einen guten Start ins neue Jahr und endlich Gelegenheit für das, was du schon lange ausprobieren möchtest.",
        ],
        [
          "Für ein gutes neues Jahr",
          "Ich hoffe, das neue Jahr bringt dir volle Tische, ruhige Nächte und gute Nachrichten von den Menschen, die du liebst.",
        ],
      ),
      group(
        "Familie",
        [
          "Zum Frühlingsfest",
          "新年快乐！Ich wünsche euch Gesundheit und Glück. Am liebsten würde ich jetzt mit euch am Tisch sitzen und mir noch eine Portion nehmen.",
        ],
        [
          "Ein Gruß nach Hause",
          "Heute liegen viele Kilometer zwischen uns. Ich denke an euch und freue mich auf den Tag, an dem ich wieder bei euch vor der Tür stehe.",
        ],
        [
          "Für euch zum neuen Jahr",
          "Ich sehe uns noch zusammen Teigtaschen falten, und keine sah aus wie die andere. Ich wünsche euch ein Jahr voller Gesundheit und solcher Abende.",
        ],
      ),
    ],
  },
  {
    name: "Valentinstag",
    groups: [
      group(
        "Romantisch",
        [
          "Für dich, heute und sonst auch",
          "Ich brauche eigentlich keinen besonderen Tag, um dir das zu sagen. Aber heute schreibe ich es auf: Ich bin sehr gern mit dir zusammen.",
        ],
        [
          "Mein Lieblingsmensch",
          "Mit dir fühlt sich ein ganz normaler Mittwoch an wie ein kleiner Urlaub. Danke, dass du da bist.",
        ],
        [
          "Für dich, mein Herz",
          "Ich mag, wie du mich ansiehst, wenn ich wieder zu viel rede. Und ich mag, dass du trotzdem zuhörst.\n\nIch liebe dich.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Alles Liebe zum Valentinstag",
          "Ich habe dir keine Rosen gekauft. Dafür überlasse ich dir heute die Fernbedienung und das letzte Stück Schokolade. Größer kann Liebe kaum sein.",
        ],
        [
          "Du und ich",
          "Wir sind wie Socken in der Waschmaschine. Manchmal verliert man sich kurz, aber am Ende gehören wir zusammen.",
        ],
        [
          "Für meinen Lieblingsmenschen",
          "Danke, dass du meine Witze immer noch lustig findest. Zumindest tust du sehr überzeugend so.",
        ],
      ),
    ],
  },
  {
    name: "Hochzeit",
    groups: [
      group(
        "Herzlich",
        [
          "Zu eurer Hochzeit",
          "Ich wünsche euch, dass ihr euch auch in vielen Jahren noch mitten in einem vollen Raum anseht und sofort wisst, was der andere gerade denkt.",
        ],
        [
          "Alles Liebe für euch beide",
          "Wenn es heute zwischendurch zu trubelig wird, stehlt euch für ein paar Minuten davon, nur ihr zwei.",
        ],
        [
          "Für euren schönsten Tag",
          "Ich war dabei, als aus euch zweien ein Wir wurde, und ich freue mich so sehr für euch. Feiert heute, bis die Schuhe drücken.",
        ],
      ),
      group(
        "Elegant",
        [
          "Für euren gemeinsamen Weg",
          "Ich wünsche euch ein Zuhause, in dem ihr beide gehört werdet und eure eigenen Träume genauso viel Platz haben wie die gemeinsamen.",
        ],
        [
          "Für euer Leben zu zweit",
          "Ich wünsche euch, dass ihr auch nach vielen gemeinsamen Jahren noch neue Seiten aneinander entdeckt.",
        ],
        [
          "Zur Vermählung alles Gute",
          "Möge eure Ehe ein Ort sein, an dem ihr beide ausruhen und wachsen könnt. Ich wünsche euch Geduld für die schweren Tage und Leichtigkeit für alle anderen.",
        ],
      ),
    ],
  },
  {
    name: "Jahrestag",
    groups: [
      group(
        "Romantisch",
        [
          "Ein weiteres Jahr mit dir",
          "Wenn ich an uns denke, sehe ich uns in der Küche stehen, Musik hören und beim Kochen die Zeit vergessen. Von solchen Abenden wünsche ich mir noch ganz viele.",
        ],
        [
          "Für uns zwei",
          "Heute würde ich am liebsten mit dir noch einmal an den Ort gehen, an dem alles angefangen hat. Weißt du noch, wie aufgeregt wir waren?",
        ],
        [
          "Auf uns",
          "Ein Jahr mehr mit dir heißt für mich ein Jahr mehr Lachen beim Frühstück, Händchenhalten im Kino und ruhige Sonntage. Ich würde jeden davon wieder so wählen.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Auf ein weiteres Jahr",
          "Ich teile mit dir sogar meine Pommes. Falls du dich je gefragt hast, wie ernst es mir mit uns ist.",
        ],
        [
          "Du und ich",
          "Nach all der Zeit weiß ich immer noch nicht, was wir heute Abend essen sollen. Aber mit wem ich am liebsten am Tisch sitze, weiß ich ganz genau.",
        ],
        [
          "Glückwunsch, du hältst es aus",
          "Noch ein Jahr, in dem du meine Playlists im Auto erträgst. Ich weiß das wirklich zu schätzen. Und dich noch viel mehr.",
        ],
      ),
    ],
  },
  {
    name: "Geburt & Taufe",
    groups: [
      group(
        "Herzlich",
        [
          "Willkommen, kleiner Mensch",
          "Wie schön, dass du da bist. Ich wünsche dir Eltern mit viel Geduld und ein Zuhause voller Lachen. Das Erste hast du schon, das Zweite kommt bestimmt.",
        ],
        [
          "Zur Geburt alles Liebe",
          "Ich freue mich so sehr mit euch. Genießt die ersten Wochen, auch wenn sie müde machen. Wenn ihr Essen oder eine Stunde Schlaf braucht, meldet euch.",
        ],
        [
          "Für eure kleine Familie",
          "Gestern wart ihr noch zu zweit, heute schon zu dritt. Ich wünsche euch viele ruhige Nächte und noch mehr Momente, in denen ihr einfach nur staunt.",
        ],
      ),
      group(
        "Taufe",
        [
          "Zu deiner Taufe",
          "Ich wünsche dir, dass du immer Menschen um dich hast, die auf dich aufpassen und dich trotzdem deinen eigenen Weg gehen lassen.",
        ],
        [
          "Alles Gute zum Tauftag",
          "Heute feiern alle dich, auch wenn du davon später nichts mehr weißt. Wir erzählen dir dann gern, wie schön es war.",
        ],
        [
          "Für deinen Weg",
          "Ich wünsche dir Mut für neue Wege, Freunde, die mit dir lachen, und an jedem Tag einen Grund, dich behütet zu fühlen.",
        ],
      ),
    ],
  },
  {
    name: "Neues Zuhause",
    groups: [
      group(
        "Herzlich",
        [
          "Willkommen im neuen Zuhause",
          "Ich wünsche euch, dass sich die neuen Räume schnell nach euch anfühlen. Und dass dort bald die erste Tasse Kaffee mit Freunden getrunken wird.",
        ],
        [
          "Alles Gute zum Einzug",
          "Möge euer neues Zuhause voller Licht, guter Gespräche und offener Türen sein. Auf viele schöne Jahre dort.",
        ],
        [
          "Auf eure neuen vier Wände",
          "Ich hoffe, die Kartons sind bald ausgepackt und das Sofa steht am richtigen Platz. Ich komme gern zur Einweihung, mit Brot und Salz.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Endlich angekommen",
          "Ihr habt den Umzug überstanden. Jetzt fehlt nur noch, dass ihr wisst, in welchem Karton der Korkenzieher ist.",
        ],
        [
          "Glückwunsch zur neuen Wohnung",
          "Neue Wohnung, neue Nachbarn, neues Glück. Und eine neue Ausrede, warum noch keine Bilder an der Wand hängen.",
        ],
        [
          "Herzlich willkommen daheim",
          "Ich bringe zur Einweihung Pflanzen mit. Ich gieße sie auch, versprochen, zumindest beim ersten Besuch.",
        ],
      ),
    ],
  },
  {
    name: "Prüfung & Abschluss",
    groups: [
      group(
        "Herzlich",
        [
          "Du hast es geschafft",
          "Ich weiß, wie viel Zeit du dir dafür genommen hast und wie oft du trotzdem gezweifelt hast. Ich freue mich riesig für dich. Heute feiern wir!",
        ],
        [
          "Herzlichen Glückwunsch zum Abschluss",
          "Du hast so lange auf diesen Moment hingearbeitet. Ich hoffe, du kannst ihn heute in Ruhe genießen und stolz auf dich sein.",
        ],
        [
          "Ich bin so stolz auf dich",
          "Ich habe die späten Abende und die vollen Schreibtische gesehen. Dass du jetzt fertig bist, hast du dir verdient. Lass dich heute richtig feiern.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Endlich geschafft",
          "Herzlichen Glückwunsch! Ab heute darfst du wieder ein Buch aufschlagen, ohne dir etwas merken zu müssen.",
        ],
        [
          "Bestanden",
          "Ich habe deinen neuen Lernplan fertig. Heute ausschlafen, morgen feiern und übermorgen schauen wir weiter.",
        ],
        [
          "Glückwunsch zum Abschluss",
          "Jetzt darfst du ganz offiziell so tun, als hättest du alles schon immer gewusst. Ich glaube es dir sowieso.",
        ],
      ),
    ],
  },
  {
    name: "Ruhestand",
    groups: [
      group(
        "Herzlich",
        [
          "Alles Gute für die neue Zeit",
          "Nach so vielen Jahren voller Termine gehört dein Kalender jetzt ganz dir. Ich wünsche dir, dass du ihn mit lauter Dingen füllst, auf die du dich freust.",
        ],
        [
          "Zum Ruhestand",
          "Danke für alles, was du all die Jahre gegeben hast. Jetzt ist Zeit für langes Frühstück, späte Spaziergänge und alles, was bisher warten musste.",
        ],
        [
          "Auf deine freien Tage",
          "Ich bin gespannt, was du mit all der Zeit anfängst. Wenn du für irgendetwas davon Gesellschaft suchst, weißt du, wo du mich findest.",
        ],
      ),
      group(
        "Kollegial",
        [
          "Danke für die gemeinsamen Jahre",
          "Du hast unser Team mit deinem Wissen geprägt und mit deiner Ruhe, wenn es hektisch wurde. Du wirst uns fehlen. Genieß jeden freien Tag.",
        ],
        [
          "Alles Gute zum Abschied",
          "Ab Montag wird hier vieles anders, vor allem die Kaffeepausen. Wir wünschen dir eine wunderbare Zeit und freuen uns, wenn du mal vorbeischaust.",
        ],
        [
          "Für deinen Ruhestand",
          "Kein Wecker, keine Besprechung, kein Postfach. Wir sind ein bisschen neidisch und wünschen dir trotzdem von Herzen, dass du jede Minute genießt.",
        ],
      ),
    ],
  },
  {
    name: "Muttertag & Vatertag",
    groups: [
      group(
        "Herzlich",
        [
          "Danke für alles",
          "Ich merke immer öfter, wie viel von dir in mir steckt. Bei manchen Dingen nervt es mich, bei den meisten bin ich sehr froh darüber. Danke, dass du da bist.",
        ],
        [
          "Für dich heute",
          "Du hast mir das Fahrradfahren beigebracht, meine Tränen getrocknet und mir Mut gemacht, wenn ich ihn nicht hatte. Heute möchte ich einfach Danke sagen.",
        ],
        [
          "Alles Liebe für dich",
          "Ich rufe dich heute an, aber ich wollte es dir auch aufschreiben: Ich hab dich lieb, und ich bin dankbar für jeden Sonntag an deinem Tisch.",
        ],
      ),
      group(
        "Humorvoll",
        [
          "Zum Ehrentag",
          "Danke, dass du mich großgezogen hast, obwohl ich dir die Sache nicht immer leicht gemacht habe. Heute koche ich. Du darfst trotzdem in der Küche stehen und Tipps geben.",
        ],
        [
          "Für die Beste der Welt",
          "Ich weiß, du sagst jedes Jahr, du brauchst nichts. Deshalb bekommst du dieses Jahr wieder genau das: mich, ganz viel Zeit und ein Stück Kuchen.",
        ],
        [
          "Für den Besten der Welt",
          "Danke für deine Ratschläge, auch die, die ich nicht befolgt habe. Im Nachhinein hattest du bei den meisten recht. Sag es aber nicht weiter.",
        ],
      ),
    ],
  },
  {
    name: "Ostern",
    groups: [
      group(
        "Herzlich",
        [
          "Frohe Ostern",
          "Ich wünsche dir freie Tage mit Sonne im Gesicht, einem langen Frühstück und Zeit für die Menschen, die dir lieb sind.",
        ],
        [
          "Ein Ostergruß für dich",
          "Endlich wird es draußen wieder hell und warm. Ich hoffe, du findest an diesen Tagen Ruhe und vielleicht auch das ein oder andere Schokoei.",
        ],
        [
          "Schöne Feiertage",
          "Ich denke an unsere Ostern, als wir die Eier immer zu gut versteckt haben. Ich wünsche dir sonnige Tage und ein volles Osternest.",
        ],
      ),
      group(
        "Familie",
        [
          "Frohe Ostern, ihr Lieben",
          "Ich freue mich auf den Spaziergang nach dem Essen, wenn alle zu satt zum Reden sind und wir trotzdem nicht aufhören. Bis bald am Tisch.",
        ],
        [
          "Für euch zu Ostern",
          "Ich schicke euch einen Frühlingsgruß und hoffe, die Kinder finden alle Eier, bevor der Hund es tut.",
        ],
        [
          "Ostern ist für uns da",
          "Ostern heißt für mich: alle wieder zusammen, Hefezopf und viel zu viel Kaffee. Ich freue mich auf euch.",
        ],
      ),
    ],
  },
  {
    name: "Dankeschön",
    groups: [
      group(
        "Persönlich",
        [
          "Danke fürs Zuhören",
          "Als ich dir davon erzählt habe, wusste ich selbst kaum, wo ich anfangen sollte. Du hast mir Zeit gelassen. Genau das habe ich gebraucht.",
        ],
        [
          "Das hat mir viel bedeutet",
          "Ich denke immer wieder daran, wie du an diesem Tag einfach für mich da warst. Ich weiß nicht, ob ich dir damals richtig dafür gedankt habe. Deshalb mache ich es heute.",
        ],
        [
          "Danke, dass du da warst",
          "Du hast nie viel Aufhebens darum gemacht, aber ich habe gemerkt, wie oft du still für mich mitgedacht hast. Danke dafür.",
        ],
      ),
      group(
        "Kurz",
        [
          "Danke für deine Zeit",
          "Du hattest selbst so viel um die Ohren und hast dir trotzdem Zeit für mich genommen. Das vergesse ich dir nie.",
        ],
        [
          "Von Herzen danke",
          "Deine Hilfe hat meinen Tag leichter gemacht. Das wollte ich dir unbedingt noch sagen.",
        ],
        [
          "Einfach danke",
          "Für deine Hilfe, deine Geduld und den Kaffee zwischendurch. Ich revanchiere mich, versprochen.",
        ],
      ),
    ],
  },
  {
    name: "Gute Besserung",
    groups: [
      group(
        "Einfühlsam",
        [
          "Ich denke an dich",
          "Du musst auf diese Nachricht nicht antworten. Ich wollte dich einfach wissen lassen, dass ich an dich denke und dir alles Gute wünsche.",
        ],
        [
          "Für dich",
          "Ich wünsche dir, dass du heute ein wenig zur Ruhe kommst. Wenn dir nach Gesellschaft ist, sitze ich auch gern einfach still neben dir.",
        ],
        [
          "Werd bald wieder gesund",
          "Lass dir die Zeit, die dein Körper braucht. Alles andere kann warten. Ich drücke dir ganz fest die Daumen.",
        ],
      ),
      group(
        "Freundschaft",
        [
          "Ich bin für dich da",
          "Ich kann dir diese Woche gern einen Einkauf abnehmen oder etwas zu essen vorbeibringen. Sag einfach, was dir gerade helfen würde.",
        ],
        [
          "Ein kleiner Gruß",
          "Unsere Spaziergänge fehlen mir. Bis du wieder Lust darauf hast, bringe ich den Kaffee gern zu dir. Gute Besserung!",
        ],
        [
          "Gute Besserung",
          "Ich hab dir einen Stapel Lieblingsfilme zusammengesucht. Ich bring sie vorbei, wenn du magst, und koche sogar Suppe dazu.",
        ],
      ),
    ],
  },
  {
    name: "Beileid",
    groups: [
      group(
        "Einfühlsam",
        [
          "In stiller Anteilnahme",
          "Mir fehlen die richtigen Worte, und vielleicht gibt es sie auch nicht. Ich denke an dich und bin da, wann immer du reden oder einfach nicht allein sein möchtest.",
        ],
        [
          "Ich denke an dich",
          "Ich habe so viele warme Erinnerungen an unsere gemeinsamen Begegnungen. Ich wünsche dir viel Kraft in dieser Zeit und Menschen, die dich halten.",
        ],
        [
          "Mein tiefes Mitgefühl",
          "Du musst nichts erklären und auf nichts antworten. Ich wollte dir nur sagen, dass ich an dich denke. Wenn du etwas brauchst, bin ich da.",
        ],
      ),
      group(
        "Erinnerung",
        [
          "In Erinnerung",
          "Ich denke an die Geschichten, die bei euch am Tisch immer wieder erzählt wurden, und an das Lachen dazu. Diese Erinnerungen trage ich mit mir. Ich bin in Gedanken bei euch.",
        ],
        [
          "Was bleibt",
          "Wer so viel Liebe gegeben hat, hinterlässt eine große Lücke und ganz viele schöne Erinnerungen. Ich wünsche euch, dass diese euch mit der Zeit Trost geben.",
        ],
        [
          "Für euch in dieser Zeit",
          "Ich bin traurig mit euch. Wenn ihr in den nächsten Wochen Hilfe braucht, beim Einkaufen, beim Organisieren oder einfach zum Reden, sagt es mir.",
        ],
      ),
    ],
  },
];
