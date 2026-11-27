# Rimstugan

Kotten sitter i stugan med en tavla på väggen: *Vad rimmar på sol?* Under tavlan ligger tre kort
med bild och ord. Barnet trycker på det kort vars ord låter lika — sol och stol, katt och hatt,
mus och hus. Rätt kort ger en stjärna och paret hamnar på hyllan; efter sex par blir det fest där
varje par kan tryckas på och läsas upp.

- Tränar: fonologisk medvetenhet — rim (Lgr22: lek med språket, sambandet ljud och bokstav).
- Nio riktiga rimpar: sol–stol, katt–hatt, mus–hus, ko–sko, boll–troll, bil–pil, tåg–våg,
  häst–väst, kaka–fika. Sex av dem slumpas per omgång; distraktorerna kommer alltid från andra par.
- Ingen förlust: fel kort skakar vänligt, efter två försök lyser rätt kort och orden sägs ihop.
- Röst: färdiga mp3 från Shipholm (`ljud/`), webbläsarens talsyntes som reserv.
- Allt ritas i canvas; inga beroenden, inget CDN. `?ord=1` ritar alla ord i ett rutnät (testläge).

Texten i `ljud/roster.txt` är sanningen för rösterna: ändrar du en mening i `app.js` måste raden
finnas i roster.txt och `python3 verktyg/rost.py rimstugan` köras om (och cache-namnet i `sw.js`
bumpas).