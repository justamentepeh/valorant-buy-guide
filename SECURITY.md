# Política de Segurança

## Versões suportadas

Somente a versão mais recente do branch `main` recebe correções.

## Como reportar uma vulnerabilidade

Não abra uma issue pública. Use **Security → Report a vulnerability** (GitHub Private Vulnerability Reporting) neste repositório.

Inclua passos para reproduzir, navegador/versão e o impacto esperado. A resposta inicial deve sair em até 7 dias.

## Modelo de segurança

Este é um site 100% estático, sem servidor, login, cookies ou coleta de dados.

| Proteção | Como é feita |
| --- | --- |
| XSS | Nenhum `innerHTML`, `eval`, `new Function` ou script inline. Todo texto é inserido com `textContent`. |
| Content Security Policy | `default-src 'none'`, scripts, estilos e fonte só do próprio site, imagens só do site e de `media.valorant-api.com`, sem `connect-src`. |
| Trusted Types | `require-trusted-types-for 'script'` bloqueia qualquer injeção de HTML via strings (Chrome, Edge, Firefox e Safari atuais). |
| Clickjacking | A página se esconde quando é aberta dentro de um iframe (GitHub Pages não permite o header `frame-ancestors`). |
| Dados locais | Tudo que vem do `localStorage` ou de um backup importado passa por validação estrita (lista branca de agentes/notas, limite de tamanho, remoção de caracteres de controle e bidi). |
| Privacidade | `referrer` desativado; nenhum contato com outros servidores além das imagens, e só quando a pasta `assets/` não está presente. As notas ficam somente no navegador do usuário. |
| Script de imagens | `tools/baixar-imagens.ps1` aceita apenas HTTPS dos hosts da VALORANT-API, valida UUIDs (sem path traversal) e assinatura PNG. |
| Vazamento de dados | `tools/verificar-seguranca.ps1` procura senhas, chaves de API, tokens, portas, endereços IP e de banco de dados, caminhos locais, e-mails, backups pessoais, fotos com metadados e configurações de editor/IA em todos os arquivos. Roda também no GitHub Actions a cada push. |

Antes de cada push, rode `tools/verificar-seguranca.ps1`. No GitHub Actions a auditoria só avisa depois do envio: um segredo que chegou a ser publicado precisa ser trocado, não apenas apagado.
