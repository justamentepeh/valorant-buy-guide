/* VALORANT Pistol Buy Guide - textos da interface.
   chave: [português, inglês]. O HTML usa as chaves em data-i18n, data-i18n-label e data-i18n-placeholder.
   Vocabulário: "compra" é a combinação de itens; "nota" é a classificação dela. */
'use strict';
window.VBG_TEXT = {
  /* Topo */
  langLabel: ['Idioma', 'Language'],

  /* Agentes */
  pickTitle: ['Escolha o agente e veja o que comprar com 800 créditos.', 'Pick an agent and see what to buy with 800 credits.'],
  searchAgent: ['Buscar agente', 'Search agents'],
  roleLabel: ['Função', 'Role'],
  roleAll: ['Todos', 'All'],
  roleDuelist: ['Duelista', 'Duelist'],
  roleController: ['Controlador', 'Controller'],
  roleInitiator: ['Iniciador', 'Initiator'],
  roleSentinel: ['Sentinela', 'Sentinel'],
  agentCount: ['{n} agentes na lista', '{n} agents listed'],
  notFound: ['Nenhum agente com esse nome nesta função.', 'No agent with that name in this role.'],
  ratedShare: ['{n}% das compras com nota', '{n}% of buys rated'],
  openBuys: ['Ver compras', 'See buys'],

  /* Compras do agente */
  changeAgent: ['Trocar agente', 'Change agent'],
  sideLabel: ['Lado', 'Side'],
  defense: ['Defesa', 'Defense'],
  attack: ['Ataque', 'Attack'],
  map: ['Mapa', 'Map'],
  allMaps: ['Todos os mapas', 'All maps'],
  site: ['Site', 'Site'],
  allSites: ['Todos os sites', 'All sites'],
  groupMap: ['Para {map}', 'For {map}'],
  groupRecomendada: ['Recomendadas', 'Recommended'],
  groupBoa: ['Boas', 'Good'],
  groupAceitavel: ['Aceitáveis', 'Acceptable'],
  groupPicked: ['Escolhidas antes', 'Picked before'],
  noBest: [
    'Nenhuma compra deste lado tem nota boa ainda. Abra a lista completa para avaliar.',
    'No buy on this side has a good rating yet. Open the full list to rate them.',
  ],
  viewAll: ['Ver e editar as {n} compras', 'See and edit all {n} buys'],

  /* Montagem */
  pistols: ['Pistols', 'Pistols'],
  shields: ['Escudos', 'Shields'],
  abilities: ['Habilidades', 'Abilities'],
  mapPick: ['Indicada para {map}', 'Best for {map}'],
  picked: ['Escolhida antes', 'Picked before'],
  free: ['Grátis', 'Free'],
  extraCharge: ['{name} extra', 'Extra {name}'],
  noArmor: ['Sem escudo', 'No shield'],
  lightArmor: ['Colete leve', 'Light Shield'],
  regenArmor: ['Escudo regenerativo', 'Regen Shield'],
  remove: ['Remover', 'Remove'],
  purchase: ['Comprar', 'Buy'],

  /* Barra da compra montada */
  creditsLeft: ['créditos restantes', 'credits left'],
  rating: ['Nota', 'Rating'],
  saveGrade: ['Salvar nota', 'Save rating'],
  copy: ['Copiar', 'Copy'],
  clear: ['Limpar', 'Clear'],

  /* Notas */
  gradeRecomendada: ['Recomendada', 'Recommended'],
  gradeBoa: ['Boa', 'Good'],
  gradeAceitavel: ['Aceitável', 'Acceptable'],
  gradeRuim: ['Ruim', 'Bad'],
  gradePendente: ['Sem nota', 'Not rated'],
  allGrades: ['Todas as notas', 'All ratings'],

  /* Lista completa */
  filterRating: ['Filtrar por nota', 'Filter by rating'],
  buyCount: ['{n} compras', '{n} buys'],
  oneBuy: ['1 compra', '1 buy'],
  optionsEmpty: ['Nenhuma compra com essa nota.', 'No buys with that rating.'],
  equip: ['Equipar', 'Equip'],
  delete: ['Excluir', 'Delete'],
  savedLocal: ['Suas notas ficam salvas neste navegador.', 'Your ratings are saved in this browser.'],
  resetEdits: ['Apagar minhas edições', 'Erase my edits'],

  /* Nova compra */
  newBuy: ['Nova compra', 'New buy'],
  buyItems: ['Itens da compra', 'Items'],
  buyPlaceholder: ['Ghost + Habilidade', 'Ghost + Ability'],
  price: ['Preço', 'Price'],
  cancel: ['Cancelar', 'Cancel'],
  saveBuy: ['Salvar compra', 'Save buy'],
  close: ['Fechar', 'Close'],

  /* Rodapé e imagens */
  ratedTotal: ['{done} de {total} compras com nota.', '{done} of {total} buys rated.'],
  exportRatings: ['Exportar notas', 'Export ratings'],
  importRatings: ['Importar notas', 'Import ratings'],
  fanNotice: ['Projeto de fã, sem vínculo com a Riot Games.', 'Fan project, not affiliated with Riot Games.'],
  artAbout: ['Sobre as imagens', 'About the images'],
  artFailed: ['As imagens não carregaram', 'Images did not load'],
  artTitle: ['Imagens', 'Images'],
  artOrigin: [
    'Retratos, armas, escudos e habilidades são os arquivos oficiais do jogo, obtidos na VALORANT-API e guardados na pasta assets.',
    'Portraits, weapons, shields and abilities are the official game files, taken from VALORANT-API and kept in the assets folder.',
  ],
  artLocal: ['Agora elas vêm da pasta assets.', 'They are loading from the assets folder.'],
  artOnline: [
    'A pasta assets não foi encontrada, então elas vêm da internet.',
    'The assets folder was not found, so they are loading from the internet.',
  ],
  artNone: [
    'Nenhuma imagem carregou neste navegador. Confira a pasta assets ou a sua conexão.',
    'No image has loaded in this browser. Check the assets folder or your connection.',
  ],
  artUpdate: ['Quando sair um agente novo, rode', 'When a new agent comes out, run'],

  /* Avisos */
  ratingSaved: ['Nota salva.', 'Rating saved.'],
  resetDone: ['Suas edições foram apagadas.', 'Your edits were erased.'],
  buySaved: ['Compra salva.', 'Buy saved.'],
  exported: ['Notas exportadas.', 'Ratings exported.'],
  imported: ['Notas importadas.', 'Ratings imported.'],
  copied: ['Compra copiada.', 'Buy copied.'],
  copyPrompt: ['Copie:', 'Copy:'],
  overspend: ['Passa dos 800 créditos. Tire um item antes.', 'That goes over 800 credits. Remove an item first.'],
  adjustedBudget: ['O que não cabia com essa pistol foi retirado.', 'Items that no longer fit were removed.'],
  incompatible: [
    'Os itens desta compra não fecham com o preço dela. Confira antes de usar.',
    'The items in this buy do not add up to its price. Check it before using.',
  ],
  invalidData: ['Preencha os itens e um preço de 0 a 800.', 'Fill in the items and a price from 0 to 800.'],
  duplicated: ['Essa compra já existe neste lado.', 'This buy already exists on this side.'],
  customLimit: ['Você chegou ao limite de compras criadas.', 'You reached the limit of custom buys.'],
  fileTooLarge: ['O arquivo passa de 2 MB.', 'The file is larger than 2 MB.'],
  fileNotJson: ['Escolha um arquivo .json.', 'Choose a .json file.'],
  fileInvalid: ['O arquivo está corrompido ou não é um backup.', 'The file is damaged or is not a backup.'],
  fileUnknown: ['Este arquivo não é um backup do guia.', 'This file is not a backup from this guide.'],
  fileUnreadable: ['Não foi possível ler o arquivo.', 'The file could not be read.'],
  confirmImport: [
    'Importar troca todas as suas notas pelas do arquivo. Continuar?',
    'Importing replaces all your ratings with the ones in the file. Continue?',
  ],
  resetConfirm: [
    'Apagar todas as notas e compras que você criou neste navegador?',
    'Erase every rating and buy you created in this browser?',
  ],
  deleteConfirm: ['Excluir esta compra?', 'Delete this buy?'],

  /* Nomes usados ao montar o nome de uma compra */
  nameLight: ['Colete leve', 'Light Shield'],
  nameRegen: ['Escudo regenerativo', 'Regen Shield'],
  freeAbility: ['Habilidade grátis', 'Signature ability'],
};
