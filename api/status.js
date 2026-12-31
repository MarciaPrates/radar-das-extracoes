module.exports = (req, res) => {
  res.setHeader("Content-Type", "application/json");

  res.status(200).json({
    sistema: "Radar das Extrações",
    status: "online",
    versao: "1.0",
    loterias: [
      "Rio de Janeiro",
      "Look",
      "Nacional",
      "Federal"
    ],
    premios_analisados: 1,
    periodo_analise: 15,
    atualizacao: 60,
    mensagem: "API funcionando corretamente!"
  });
};
