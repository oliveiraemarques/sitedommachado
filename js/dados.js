// Tudo o que muda no dia a dia fica aqui: preços, horário, promoções.
// Preços copiados de dommachadopizzaria.menudino.com em 28/12/2026. Se mudar lá, mude aqui.
const DOM = {
  whatsapp: "5567996771859",

  // 0 = domingo, 1 = segunda ... 6 = sábado
  diasAbertos: [2, 3, 4, 5, 6, 0],
  abre: "18:30",
  fecha: "22:45",

  // As oito fatias da capa, na ordem do relógio. O nome precisa ser igual ao do cardápio.
  // A foto de cada uma fica em img/fatias.
  fatias: ["Filé ao Alho", "Costela Desfiada", "Pepperoni Tradicional", "Dom Supreme Carne", "Chocobranco com Morango", "Parmegiana de Filé", "Calabresa com Cebola", "Moda Dom Machado"],

  // Pizzas: [nome, ingredientes, preço média, preço grande, "sem foto" se não houver foto]
  // A foto fica em img/pizzas com o nome em minúsculas, sem acento e com hífens.
  cardapio: {
    "Salgadas": [
      ["2 Queijos", "Mussarela e parmesão", 60, 70],
      ["4 Queijos", "Mussarela, parmesão, catupiry e provolone defumado", 70, 80],
      ["Bacon Catupiry", "Mussarela, bacon, catupiry e tomate", 60, 70],
      ["Bacon e Milho", "Mussarela, bacon e milho", 52, 62],
      ["Bacon Frango", "Mussarela, frango, bacon e orégano", 60, 72],
      ["Baiana", "Mussarela, calabresa, catupiry, pimentão e pimenta calabresa", 65, 75],
      ["Calabacon", "Mussarela, calabresa, bacon e orégano", 60, 70],
      ["Calabresa com Catupiry", "Mussarela, calabresa e catupiry", 65, 72],
      ["Calabresa com Cebola", "Mussarela, calabresa e cebola", 50, 60],
      ["Calabresa sem Cebola", "Mussarela e calabresa", 48, 58],
      ["Filé ao Alho", "Mussarela, filé bovino, catupiry, alho frito, azeitona e orégano", 85, 95],
      ["Frango com Catupiry", "Mussarela, filé de frango e catupiry", 72, 80],
      ["Lombo ao Creme", "Mussarela, lombo defumado e catupiry", 68, 78],
      ["Marguerita Tradicional", "Mussarela e tomate italiano", 60, 70],
      ["Moda Dom Machado", "Mussarela, filé de frango, calabresa, bacon, catupiry e tomate italiano", 88, 98],
      ["Mussarela", "Molho e mussarela", 50, 60],
      ["Napolitana", "Mussarela, tomate italiano, catupiry e parmesão", 65, 75],
      ["Pepperoni Especial", "Mussarela, pepperoni, cream cheese, parmesão e orégano", 76, 86],
      ["Pepperoni Tradicional", "Mussarela, pepperoni e orégano", 70, 80],
      ["Portuguesa", "Mussarela, presunto, ovo, catupiry e pimentão", 75, 85],
      ["Strogonoff de Carne", "Molho strogonoff, filé bovino, mussarela, catupiry e batata palha", 100, 110],
      ["Strogonoff de Frango", "Molho strogonoff, filé de frango, mussarela e batata palha", 75, 85, "sem foto"],
      ["Vegetariana", "Mussarela, milho, brócolis, palmito, cebola, pimentão e orégano", 65, 76]
    ],
    "Premium": [
      ["Calabresa Supreme", "Mussarela em dobro, calabresa, palmito, tomate, catupiry, azeitona e orégano", 90, 100],
      ["Costela Desfiada", "Mussarela em dobro, costela, cream cheese, pimenta biquinho, cebola roxa e cebolinha", 100, 110],
      ["Dom Felipe", "Mussarela, filé bovino, calabresa, catupiry, pimentão, parmesão, azeitona e orégano", 100, 110],
      ["Dom Rafael", "Mussarela, filé de frango, milho, cream cheese e bacon", 85, 95],
      ["Dom Supreme Carne", "Mussarela em dobro, filé bovino, calabresa, bacon, palmito, tomate, catupiry, azeitona e orégano", 100, 120],
      ["Filé Supreme", "Mussarela em dobro, filé bovino, tomate, palmito, catupiry, azeitona e orégano", 100, 110],
      ["Frango Supreme", "Mussarela em dobro, filé de frango, catupiry, milho, bacon, batata palha, azeitona e orégano", 100, 110],
      ["Marguerita Supreme", "Mussarela, mussarela de búfala, calabresa, tomate cereja e manjericão", 100, 110],
      ["Parmegiana de Filé", "O parmegiana do domingo, em forma de pizza", 95, 105],
      ["Parmegiana de Frango", "O parmegiana do domingo, na versão de frango", 90, 100],
      ["Rockstar", "Mussarela, calabresa, alho frito, parmesão, cream cheese, azeitona e orégano", 75, 85]
    ],
    "Pan e barbecue": [
      ["Bauru", "Mussarela, presunto, tomate, azeitona e orégano", 52, 62],
      ["Corn e Bacon", "Mussarela, milho, bacon e orégano", 52, 62],
      ["Formaggio", "Muita mussarela e orégano", 52, 62],
      ["Frango Barbecue", "Mussarela, filé de frango, barbecue e catupiry", 45, 55],
      ["Toscana", "Mussarela, calabresa, cebola, alho frito e orégano", 52, 62],
      ["BBQ Oficial", "Barbecue da casa, mussarela, bacon defumado e cream cheese", 54.9, 59.9, "sem foto"],
      ["Calabria BBQ", "Barbecue da casa, mussarela, calabresa, orégano e azeitona", 59.9, null, "sem foto"]
    ],
    "Doces": [
      ["Cacau e Malte", "Massa pan, creme de leite, chocolate e Ovomaltine", 55, 65],
      ["Choco Ninho", "Creme de leite, chocolate ao leite e leite Ninho", 60, 70],
      ["Chocobranco com Morango", "Chocolate branco e morango", 70, 80],
      ["Chocoleite com Morango", "Chocolate ao leite e morango", 70, 80],
      ["Nutella", "Creme de leite e creme de avelã", 70, 80],
      ["Ovomaltine", "Creme de leite, chocolate e Ovomaltine", 55, 65],
      ["Prestígio", "Creme de leite, chocolate e coco em flocos", 55, 65],
      ["Sonho Dourado", "Chocolate branco, Sonho de Valsa, Ouro Branco, Nutella e morango", 90, 100, "sem foto"]
    ]
  },

  // Itens de preço único: [nome, descrição, preço]
  outros: {
    "Combos": [
      ["Combo 1", "Uma salgada (Bacon e Milho, Calabresa sem Cebola ou Frango Barbecue) e uma doce (Choco Ninho, Ovomaltine ou Prestígio)", 99.9],
      ["Combo 2", "Uma salgada (Bacon Frango, Calabacon ou Lombo ao Creme) e uma doce (Choco Ninho, Ovomaltine ou Prestígio)", 119.9],
      ["Pizza + Refri", "Fanta ou Sprite 2 L e uma salgada: 2 Queijos, Bacon Catupiry, Bacon Frango, Calabacon, Calabresa com Catupiry, Lombo ao Creme, Marguerita Tradicional ou Strogonoff de Frango", 79.9]
    ],
    "Bebidas": [
      ["Coca-Cola 2 L", "Normal ou zero", 15], ["Fanta ou Sprite 2 L", "", 13], ["Coca-Cola 350 ml", "", 7], ["Coca-Cola ou Fanta mini", "", 3.5],
      ["Sprite Lemon Fresh 510 ml", "", 5], ["Suco Del Valle", "", 7], ["Suco Kapo", "Morango ou uva", 4], ["Água", "Com ou sem gás", 3.5], ["Monster", "", 10],
      ["Antarctica Original 600 ml", "", 14], ["Heineken long neck", "", 10], ["Amstel 269 ml", "", 5]
    ]
  },

  bordas: [["Requeijão", 2], ["Cheddar", 5], ["Catupiry", 16], ["Cream cheese", 16], ["Chocolate ao leite", 16], ["Nutella", 18], ["Mussarela", 20], ["Coliseu (mussarela, calabresa e catupiry)", 20]],

  // Promoções por dia da semana: [nome, texto]
  promocoes: {
    2: ["Terça sem Cozinha", "Deixe o fogão de lado e aproveite os combos da casa."],
    3: ["Quarta do Estudante", "Juntou quatro pessoas ou mais? A sobremesa é por conta da casa."],
    4: ["Quinta já é Quase Sexta", "Combos para reunir a galera antes do fim de semana."]
  }
};
