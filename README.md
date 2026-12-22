# VALORANT Pistol Buy Guide

Guia pessoal de compras para o **pistol round (800 créditos)** do VALORANT: escolha o agente, veja o que comprar na defesa e no ataque, monte a compra com escudos e habilidades e dê nota às suas combinações.

<p>
  <img src="docs/agentes.jpg" width="49%" alt="Lista dos 30 agentes, com a Jett em destaque">
  <img src="docs/compras.jpg" width="49%" alt="Compras da Killjoy na defesa, com a barra de 800 créditos">
</p>

## Recursos

- 30 agentes com artes oficiais (retrato, fundo, função e habilidades). A página toma a cor oficial do agente escolhido.
- Compras em ordem: primeiro as indicadas para o mapa e o bombsite, depois Recomendadas, Boas e Aceitáveis.
- Cada compra é uma barra de 800 créditos: a largura de cada item é o preço dele.
- Montagem com as 6 pistols, os 2 escudos e as habilidades, sempre mostrando quantos créditos sobram.
- Textos em português e inglês. Funciona em computador e celular, no Chrome, Edge, Firefox e Safari.
- Atalhos: `B` abre e fecha as compras, `/` busca um agente e `Esc` volta.
- Notas salvas no navegador (`localStorage`), com exportação e importação em JSON.
- Funciona offline: as imagens otimizadas ficam em `assets/`. Sem essa pasta, o site usa as originais da VALORANT-API (mais pesadas).
- Sem dependências, sem build e sem servidor.

## Como usar

- **Online:** publique no GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).
- **Local:** abra `index.html` no navegador (ou rode `ABRIR_GUIA.bat`).

As notas ficam guardadas por endereço: as que você deu no arquivo local não aparecem sozinhas no site publicado. No rodapé, use **Exportar notas** no local e **Importar notas** no site. Não envie esse arquivo de backup para o repositório.

## Estrutura

```
index.html            Marcação + Content Security Policy
css/styles.css        Estilos
js/i18n.js            Textos da interface (português e inglês)
js/data.js            Agentes, avaliações e regras por mapa
js/kits.js            Preços, slots e apelidos das habilidades
js/app.js             Lógica da aplicação
assets/               PNGs otimizados da VALORANT-API
fonts/                Fonte Archivo (licença OFL incluída)
icone.svg             Ícone da aba do navegador
docs/                 Fotos das telas usadas neste README
tools/                Scripts de atualização de imagens e auditoria
.github/workflows/    Auditoria automática a cada push
```

## Editar o guia

Em `js/data.js`, cada linha é uma compra: `[id, compra, preço, nota na defesa, nota no ataque]`.

```js
['b1', 'Ghost + Bang', 750, REC, BOA],
```

- Para mudar uma nota, troque `REC`, `BOA`, `ACE`, `RUIM` ou `PEND`.
- Compra nova entra no fim da lista com o próximo id. Não renumere: o id liga a compra às notas salvas no navegador.
- Agente novo: um bloco em `js/data.js` (com a cor dele em `color`), uma linha em `js/kits.js` e `BAIXAR_IMAGENS.bat` para as artes.

## Atualizar imagens

Execute `BAIXAR_IMAGENS.bat` (Windows). Ele baixa da [VALORANT-API](https://valorant-api.com) só as artes que faltam em `assets/` e as redimensiona.

As imagens que já estão no repositório foram comprimidas, e o script não mexe nelas. `BAIXAR_IMAGENS.bat -Force` baixa tudo de novo, na versão mais pesada.

## Segurança

Veja [SECURITY.md](SECURITY.md). Antes de cada push, procure senhas, chaves, portas e dados locais esquecidos:

```powershell
powershell -ExecutionPolicy Bypass -File tools\verificar-seguranca.ps1
```

## Aviso legal

Projeto de fã, sem fins lucrativos. VALORANT Pistol Buy Guide isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

As imagens do jogo pertencem à Riot Games e não estão cobertas por nenhuma licença deste repositório. A fonte Archivo é de The Archivo Project Authors, sob a licença SIL Open Font License 1.1 (`fonts/OFL.txt`).
