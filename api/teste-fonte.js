module.exports = async (req, res) => {
  const fontes = {
    rio: "rio-de-janeiro",
    look: "goias",
    nacional: "nacional",
    federal: "federal"
  };

  const resultados = await Promise.all(
    Object.entries(fontes).map(async ([nome, slug]) => {
      try {
        const url =
          `https://www.radardobicho.com.br/resultados/${slug}`;

        const resposta = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0",
            "Accept": "text/html"
          }
        });

        const html = await resposta.text();

        const titulo = html.match(
          /<title[^>]*>(.*?)<\/title>/i
        );

        return {
          loteria: nome,
          status_http: resposta.status,
          conectado: resposta.ok,
          titulo: titulo ? titulo[1] : "Título não encontrado",
          tamanho: html.length
        };

      } catch (erro) {
        return {
          loteria: nome,
          conectado: false,
          erro: erro.message
        };
      }
    })
  );

  res.status(200).json({
    sistema: "Radar das Extrações",
    teste: "Conexão com fontes externas",
    resultados
  });
};
