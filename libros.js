// id | título | título en el lomo | autor | género | páginas aproximadas (solo para el grosor) | proporción portada | color lomo | color texto | letra | estado | nota | inicio/fin
// Las páginas son estimaciones: solo deciden lo grueso que se ve el libro.
// Quien no tiene portada en /covers lleva "-" delante del id.
const LIBROS = `
fightclub|Fight Club||Chuck Palahniuk|Novela|220|.665|#0d0a0a|#f0d9d0|c|leer
intothewild|Into the Wild||Jon Krakauer|No ficción|230|.646|#6f6d8c|#ffffff|c|leer
psycho|American Psycho||Bret Easton Ellis|Novela|400|.62|#8f5f45|#fbeee2|s|leer
vendetta|V for Vendetta||Alan Moore|Ciencia ficción|300|.646|#16211a|#e23a2e|c|leer
jurassic|Jurassic Park||Michael Crichton|Ciencia ficción|450|.56|#fefffe|#b3202c|c|leer
norwegian|Norwegian Wood||Haruki Murakami|Novela|300|.646|#6b6a2c|#ffffff|g|leer
morel|La invención de Morel||Adolfo Bioy Casares|Ciencia ficción|130|.633|#5656a4|#fff6b8|s|leer
castle|We Have Always Lived in the Castle|We Have Always Lived in the Castle|Shirley Jackson|Terror|150|.665|#0a0a0a|#f0f0f0|s|leer
mercedes|Mister Mercedes||Stephen King|Misterio|440|.636|#f0eeec|#7a1717|s|leer
window|The Woman in the Window||A. J. Finn|Misterio|430|.665|#0b1524|#f0503c|s|leer
girltrain|The Girl on the Train||Paula Hawkins|Misterio|330|.665|#123b35|#ffffff|c|leer
ataudes|Tres ataúdes blancos||Antonio Ungar|Novela|280|.633|#e4e4e4|#8a3414|s|leer
frequency|Frequency||Douglas E. Richards|Ciencia ficción|400|.665|#0a1a2c|#a9e6f5|g|leer
fruitfly|Fruit Fly||Josh Silver|Novela|350|.646|#b6fb4a|#1a1a10|g|leer
kafka|Letter to the Father / Brief an den Vater|Letter to the Father|Franz Kafka|No ficción|130|.636|#f6ce55|#141211|s|leer
-nevertoosmall|Never Too Small||Joel Beath, Elizabeth Price|No ficción|300|.75|#f3efe6|#2d3a35|s|leer
psicoanalista|El psicoanalista||John Katzenbach|Misterio|520|.618|#2d2617|#e9e2bd|c|leer
elephants|Elephants Can Remember||Agatha Christie|Misterio|240|.62|#d9382c|#fff3e2|s|leer
elegia|Elegía para un americano||Siri Hustvedt|Novela|380|.68|#f0bf48|#1a1512|g|leer
muertas|Las muertas||Jorge Ibargüengoitia|Novela|190|.62|#fbfbfb|#c22a2a|s|leer
handmaid|The Handmaid's Tale||Margaret Atwood|Ciencia ficción|320|.661|#a93420|#fbe3da|s|leer
flesh|Flesh||David Szalay|Novela|360|.662|#373117|#f39a68|s|leer
testaments|The Testaments||Margaret Atwood|Ciencia ficción|420|.655|#0b0f4e|#7ee459|g|leer
manacled|Manacled||SenLinYu|Fantasía|900|.601|#333333|#dcdcdc|s|leer
music|How Music Works||David Byrne|No ficción|350|.62|#ffffff|#181717|g|leer
shining|The Shining||Stephen King|Terror|450|.614|#274f63|#f3dc94|s|leer
it|It||Stephen King|Terror|1130|.604|#1f2419|#e2322f|s|leer
creative|The Creative Act||Rick Rubin|No ficción|430|.674|#c4c7bf|#111616|g|leer
beforeiforget|Before I Forget||Tory Henwood Hoen|Novela|300|.661|#fdfbdc|#c92fc4|c|leer
notquite|Not Quite Dead Yet||Holly Jackson|Misterio|390|.661|#1d1a5c|#ffffff|c|leer
blink|Blink: The Power of Thinking Without Thinking|Blink|Malcolm Gladwell|No ficción|290|.649|#fbfdff|#3f86c4|s|leer
-silentpatient|The Silent Patient||Alex Michaelides|Misterio|330|.655|#e9dcc6|#8e1d1d|s|leer
midnight|The Midnight Library||Matt Haig|Fantasía|300|.661|#1b233a|#f3dc7c|s|leido|4|2026-08-11/2026-08-15
piranesi|Piranesi||Susanna Clarke|Fantasía|250|.665|#0b0808|#d58a52|s|leido|5|2026-08-09/2026-08-10
dontletgo|Don't Let Go||Harlan Coben|Misterio|350|.655|#f2a92c|#9c1410|c|leido|4|2026-08-05/2026-08-09
sense|The Sense of an Ending||Julian Barnes|Novela|160|.646|#f4f2d8|#2a1f2a|s|leido|3
novoy|No voy a pedirle a nadie que me crea||Juan Pablo Villalobos|Novela|270|.636|#e4e4e7|#1f3f6b|s|leido|4|2025-12-23/2025-12-25
hailmary|Project Hail Mary||Andy Weir|Ciencia ficción|480|.665|#0c0b08|#e3c352|g|leido|3|2025-12-20/2025-12-23
housemaid|The Housemaid||Freida McFadden|Misterio|330|.646|#1739cc|#f8f25a|c|leido|4|2025-12-18/2025-12-20
hugo|Victor Hugo habite chez moi||Myriam Louviot|Novela|80|.722|#cc2c2b|#ffffff|g|leido|0
bornacrime|Born a Crime||Trevor Noah|No ficción|300|.661|#2f62a8|#ffd94a|c|leido|5
kindworth|The Kind Worth Killing||Peter Swanson|Misterio|320|.655|#07090a|#5cb3dc|g|leido|5
-hp2|Harry Potter and the Chamber of Secrets|Harry Potter · Chamber of Secrets|J. K. Rowling|Fantasía|350|.665|#7c2348|#f6d27a|s|leido|4
`.trim().split('\n').map((l, n) => {
  const [id, t, s, a, g, p, r, c, i, f, st, nota = 0, fechas = ''] = l.split('|');
  return { id: id.replace('-', ''), art: id[0] !== '-', t, s: s || t, a, g, p: +p, r: +r, c, i, f, st, r5: +nota, ini: fechas.split('/')[0], end: fechas.split('/')[1] || '', past: [], note: '', at: 0, n };
});
