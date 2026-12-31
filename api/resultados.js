module.exports = async (req, res) => {
const FONTES = {
rio: "rio-de-janeiro",
look: "goias",
nacional: "nacional",
federal: "federal"
};

const ANIMAIS = [
"Avestruz", "Águia", "Burro", "Borboleta",
"Cachorro", "Cabra", "Carneiro", "Camelo",
"Cobra", "Coelho", "Cavalo", "Elefante",
"Galo", "Gato", "Jacaré", "Leão",
"Macaco", "Porco", "Pavão", "Peru",
"Touro", "Tigre", "Urso", "Veado", "Vaca"
];

function grupoDaMilhar(milhar) {
const dezena = Number(milhar.slice(-2));
return Math.ceil((dezena || 100) / 4);
}

function formatarData(data) {
const dia = String(data.getUTCDate()).padStart(2, "0");
const mes = String(data.getUTCMonth() + 1).padStart(2, "0");
const ano = data.getUTCFullYear();

return `${dia}-${mes}-${ano}`;

}

function limparHTML(html) {
return replacer
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
.replace(/<style[\s\S]*?<\/style>/gi, " ")
         .replace(/<\/(h[1-6]|p|li|div|tr|section|article)>/gi, "\n")
.replace(/<[^>]*>/g, " ")
.replace(/ /g, " ")
.replace(/&/g, "&")
.replace(/</g, "<")
.replace(/>/g, ">")
.replace(/'|'/g, "'")
.replace(/"/g, '"')
.replace(/&#(\d+);/g, (_, n) =>
String.fromCodePoint(Number(n))
)
.replace(/\s+/g, " ");
}

async function buscarLoteria(nome, slug) {
const registros = [];
const erros = [];

for (let i = 0; i < 15; i++) {
  const data = new Date();
  data.setUTCHours(12, 0, 0, 0);
  data.setUTCDate(data.getUTCDate() - i);

  const dataFormatada = formatarData(data);

  const url =
    `https://www.radardobicho.com.br/resultados/${slug}/${dataFormatada}`;

  try {
    const resposta = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "text/html"
      },
      signal: AbortSignal.timeout(15000)
    });

    if (!resposta.ok) {
      erros.push({
        data: dataFormatada,
        status: resposta.status
      });
      continue;
    }

    const html = await resposta.text();
    const texto = limparHTML(html);

    // Procura somente os blocos das extrações.
    const blocos = texto.split(
      /(?=(?:PPT|PTM|PTV|PTN|CORUJA|LOOK|NACIONAL|FEDERAL)\s+\d{1,2}h\d{2})/i
    );

    for (const bloco of blocos) {
      // Ignora Malukinha e outras modalidades.
      if (/MALUKINHA/i.test(bloco.slice(0, 100))) {
        continue;
      }

      const horario = bloco.match(
        /(?:PPT|PTM|PTV|PTN|CORUJA|LOOK|NACIONAL|FEDERAL|PT)\s+(\d{1,2}h\d{2})/i
      );

      if (!horario) continue;

      const resultado = bloco.match(
        /1º\s+(\d{4})\s+([A-Za-zÀ-ÿ]+)\s+grupo\s+(\d{1,2})/i
      );

      if (!resultado) continue;

      const milhar = resultado[1];
      const grupo = grupoDaMilhar(milhar);

      registros.push({
        loteria: nome,
        data: dataFormatada,
        horario: horario[1].replace("h", ":"),
        milhar,
        grupo,
        animal: ANIMAIS[grupo - 1]
      });
    }

  } catch (erro) {
    erros.push({
      data: dataFormatada,
      erro: erro.message
    });
  }
}

// Evita resultados duplicados.
const unicos = new Map();

registros.forEach(item => {
  const chave = `${item.data}-${item.horario}-${item.milhar}`;
  unicos.set(chave, item);
});

return {
  loteria: nome,
  total: unicos.size,
  resultados: Array.from(unicos.values()),
  erros
};

}

try {
const resultados = await Promise.all(
Object.entries(FONTES).map(([nome, slug]) =>
buscarLoteria(nome, slug)
)
);

res.setHeader("Cache-Control", "no-store");

return res.status(200).json({
  sistema: "Radar das Extrações",
  status: "consulta concluída",
  periodo: 15,
  premios_analisados: ["1º"],
  atualizado_em: new Date().toISOString(),
  loterias: resultados
});

} catch (erro) {
return res.status(500).json({
sistema: "Radar das Extrações",
erro: erro.message
});
}
};
