# Site da Dom Machado Pizzaria

Site estático (HTML, CSS e JavaScript), sem instalação nem etapa de build. Para ver, sirva a pasta por um servidor local (o 3D não carrega abrindo o arquivo direto; nesse caso aparece a pizza de fotos).

## Onde alterar
- `js/dados.js`: preços, sabores, bordas, combos, bebidas, horário, promoções e as oito fatias da capa.
- `index.html`: textos, endereço, pagamento e horário escrito por extenso.
- `css/estilo.css`: cores e aparência.
- `js/pizza3d.js`: a pizza em 3D da capa (biblioteca Three.js 0.180, licença MIT, em `js/three`).
- `img/3d`: foto e relevo de cada sabor da capa em 3D, mais as bordas. Trocar um sabor exige foto nova aqui e em `img/fatias` e o recorte em `RECORTES`, no início de `js/pizza3d.js`.
- `img/fatias` e `img/pizzas`: fotos. O nome do arquivo é o nome do sabor, em minúsculas, sem acento e com hífens.

## Versão de visualização
A página traz `noindex`, para não aparecer em buscadores. No lançamento, retire a linha `<meta name="robots">` do `index.html`.

Fonte Gabarito: licença SIL Open Font License.
