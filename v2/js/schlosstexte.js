// Texte des Schlosses: Bücher zum Lesen, Weissagungen der Kristallkugel, sprechende Bilder und die Gespräche der Händler.
import { FEST } from './festzeit.js';

export const BUECHER = [
  ['Die ersten Runen', 'Am Anfang gab es nur eine Handvoll Zeichen, mit dem Finger in den Schnee gemalt. Wer sie sauber zog, dem gehorchten Feuer und Wind. Wer schluderte, dem rauchte der Hut. Daran hat sich nichts geändert: Zieh jede Rune groß und in einem Zug, dann rastet sie sicher ein.'],
  ['Kleine Kunde der Elemente', 'Feuer brennt nach, Eis verlangsamt, Sturm springt von einem zum nächsten. Natur heilt und fesselt, Schatten zehrt, Arkan trifft fast immer. Ein guter Runenwächter trägt mindestens zwei Elemente bei sich, denn manche Gegner lachen über das falsche.'],
  ['Vom Ausweichen', 'Der mutigste Zauberer meines Jahrgangs blieb immer stehen. Er ist auch der mit dem kürzesten Kapitel. Ein schneller Satz zur Seite kostet nur etwas Ausdauer, und solange du springst, kann dich nichts treffen.'],
  ['Hrimgar und das Frostschloss', 'Drei Siegel halten das Tor des Schlosses verschlossen. Brich sie im Tal, dann öffnet es sich für alle. Hrimgar schläft auf seinem Thron, sagt man. Er schläft nicht.'],
  ['Unter dem Berg', 'Die Zwerge ließen ihre Mine zurück, als etwas in der Tiefe zu atmen begann. Folge den Gleisen, sie führen immer irgendwohin. Und hör auf den Dampf: Erst zischt er, dann kommt er.'],
  ['Die versunkene Wüste', 'Kein Himmel, und doch scheint dort die Sonne. In drei Pyramiden ruhen Sonnensteine. Erst wenn alle drei wach sind, gibt der Sand die große Pyramide frei. Ihr König trägt einen Panzer aus Lapislazuli und mag keine Besucher.'],
  ['Azgoroth', 'Man hat ihn dreimal erschlagen. Dreimal ist er wieder aufgestanden, das letzte Mal mit Flügeln aus Feuer. Wenn der Drache fällt, steck den Stab also noch nicht weg.'],
  ['Mirkos Preisliste, mit Randnotizen', '„Freischalten: siebenhundert. Verbessern: je nachdem.“ Darunter in anderer Schrift: „Er gibt Sammlern Rabatt.“ Und ganz klein: „Ein aufgerüsteter Zauber fällt öfter in guter Seltenheit aus Truhen. Rechne das mal aus.“'],
  ['Hausordnung', 'Erstens: Die Katze war zuerst da. Zweitens: Kein Feuerball in der Bibliothek. Drittens: Wer eine Alraune weckt, bringt sie auch wieder zum Schlafen. Viertens: Das Aquarium wird nicht als Zutat betrachtet.'],
  ['Tee gegen fast alles', 'Man nehme Mondminze, einen Löffel Honig und Geduld. Hilft gegen Kälte, Kummer und verlorene Duelle. Hilft nicht gegen Drachen. Trotzdem vorher trinken.'],
  ['Über Truhen', 'Eine Truhe öffnet sich, wenn man höflich mit einem Zauber anklopft. Die prächtigen stehen bei den Bossen, und je höher die Schwierigkeit, desto großzügiger sind sie.'],
  ['Der Turm und seine vier Zimmer', 'Jeder Wächter bekommt ein Zimmer im Schlafturm, seit das Schloss steht. Die Spiegel dort sind ehrlich, die Betten weich, und die Türen kennen ihre Bewohner. Klopf trotzdem an.'],
];
export const WEISSAGUNG = [
  'Ich sehe … eine Truhe. Sie ist näher, als du denkst.', 'Ein Fremder mit Hut wird dir helfen. Vielleicht bist du es selbst.', 'Heute gelingt dir jede Spirale. Na gut, fast jede.', 'Hüte dich vor Mimiks. Truhen haben keine Zähne.', 'Ich sehe Feuer, Flügel und einen sehr schlecht gelaunten Drachen.', 'Dein nächster Zauber trägt Gold. Oder Staub. Der Nebel ist dicht.', 'Eine Katze wird deinen Weg kreuzen. Streichle sie.', 'Du wirst Schach gegen einen Geist verlieren. Oder er gegen dich.',
  'Unter dem Sand wartet jemand mit sechs Beinen.', 'Wer zu zweit geht, fällt nur halb so tief.', 'Der Dampf in der Mine zischt immer zuerst.', 'Etwas Großes schläft unter dem Eis. Tritt leise auf.', 'Ich sehe dich … wie du in eine Kristallkugel schaust.', 'Der Mond weiß, wo dein Hut ist.', 'Dein Glück steht im Sternbild des Schlafenden Drachen.', 'Ein Trank zur rechten Zeit schlägt drei zur falschen.',
];
export const BILDWORTE = {
  Schloss: ['Zu Hause ist, wo der Kamin brennt.', 'Von draußen sieht das Schloss viel kleiner aus.'], Alchemist: ['Nicht schütteln! Und nicht trinken. Und nicht … ach, zu spät.', 'Drei Tropfen genügen. Drei!'], Zauberin: ['Haltung, junger Zauber! Handgelenk locker.', 'Ich habe meine ersten Runen auch verwackelt.'],
  Muehle: ['Hörst du das Wasser? Es mahlt Mondmehl.', 'Der Müller sucht noch immer seinen Schuh.'], Drachenhort: ['Nur ein Goldstück … er merkt es nicht … oder?', 'Pssst. Er schläft auf dem Rücken.'], Magier: ['Oh, ein neuer Nachbar! Willkommen im Turm.', 'Ich war früher in Zimmer drei.'],
  Vulkan: ['Er grummelt nur, wenn jemand hinsieht.', 'Heute wird es noch wärmer.'], Sternkarte: ['Der hellste Stern steht über deinem Zimmer.', 'Zwölf Wunder. Findest du sie alle?'], See: ['Da war doch eben eine Flosse …', 'Setz dich. Hör zu. Atme.'], Mine: ['Tock. Tock. Tock. Sie graben noch immer.', 'Bring eine Lampe mit.'],
  Phoenixnest: ['Piep! Piep-piep! … Piep?', 'Das zweite Ei wackelt schon den ganzen Tag.', 'Bald ist es groß genug zum Fliegen. Bis dahin: nicht ins Bett lassen!'], Sternenwal: ['Huuuu … uuuh …', 'Der Leuchtturmwärter grüßt und fragt nach neuen Büchern.', 'Wenn das Kleine müde wird, singt der Große.'],
  Pilzdorf: ['Quak.', 'Bitte Schuhe abtreten, wir haben gerade gefegt.', 'Die Schnecke ist seit Dienstag zum Bäcker unterwegs.'], Mondkatze: ['Mrrrrau.', 'Pssst. Sie zählt die Sterne. Bis drei kommt sie immer.', 'Unten in der Stadt geht das letzte Licht erst aus, wenn du schläfst.'],
};
export const LEUTE = {
  mirko: { name: 'Mirko', amt: 'Zauberhändler', farbe: '#b48cff', hilfe: 'Willkommen! Zeig auf eine Tafel und drück ab: Links kaufst und verbesserst du Zauber, am Pult wählst du deinen Startzauber.', gruss: ['Willkommen! Zauber, frisch gebunden, kaum gebraucht.', 'Ah, Kundschaft! Fass ruhig alles an. Außer das Grüne.', 'Schön, dich lebend zu sehen. Was darf es sein?', 'Heute im Angebot: alles, was auch gestern da war.'], kauf: ['Ein guter Griff!', 'Der wird dir Ehre machen.', 'Danke! Die Katze braucht neue Decken.'], ade: ['Komm heil zurück!', 'Und sauber zeichnen!'] },
  fadelia: { name: 'Fadelia', amt: 'Schneiderin', farbe: '#ff9ac0', hilfe: 'Willkommen, mein Schatz! Zeig auf die Tafel und drück ab: Dort kaufst du Gewänder und ziehst sie an.', gruss: ['Lass dich ansehen … ja, da geht noch was.', 'Stoffe aus fünf Welten, mein Schatz. Nadeln bitte liegen lassen.', 'Ein Held ohne Umhang? Setz dich, wir reden.', 'Auf dem Podest siehst du jedes Stück gleich angezogen.'], kauf: ['Es sitzt wie angegossen!', 'Hinreißend. Und feuerfest. Fast.', 'So geht man in einen Bosskampf!'], ade: ['Nicht knittern!', 'Komm wieder, wenn was reißt.'] },
  olwin: { name: 'Olwin', amt: 'Stabmacher', farbe: '#7fe0a0', hilfe: 'Willkommen! Zeig auf die Tafel und drück ab: Dort gibt es Zauberstäbe, Anhänger und Leuchtspuren.', gruss: ['Der Stab sucht sich den Zauberer. Ich kassiere nur.', 'Horch mal dran. Eiche flüstert, Esche singt.', 'Vorsicht, die Späne beißen. Was darf ich dir zeigen?', 'Ein Anhänger dazu? Er klimpert so schön.'], kauf: ['Gute Wahl. Er mag dich.', 'Frisch geölt und eingesungen.', 'Mit dem triffst du sogar den Mond.'], ade: ['Und nicht als Kochlöffel benutzen!', 'Pfleg ihn gut.'] },
};
// Wintergrüße in der Festzeit
if (FEST) {
  LEUTE.mirko.gruss.push('Frohe Festtage! Der Baum da hinten ist nicht verkäuflich. Ich habe gefragt.', 'Ein Zauber als Geschenk? Hält länger als Socken.');
  LEUTE.fadelia.gruss.push('Frohes Fest, mein Schatz! Für den Winter empfehle ich etwas Gefüttertes.', 'Die Strümpfe am Kamin sind von mir. Dreimal darfst du raten, welcher deiner ist.');
  LEUTE.olwin.gruss.push('Frohe Festtage! Keine Sorge, der Baum hat sich freiwillig gemeldet.', 'Unter der Tanne lehnt ein Geschenk. Ich verrate nichts. Es fegt gern.');
  WEISSAGUNG.push('Ich sehe ein Päckchen unter einer Tanne. Es wartet auf dich.', 'Jemand wird heute eine Schneekugel schütteln.');
}
