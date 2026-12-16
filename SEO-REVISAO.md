# Homologação — versão 3
- Linguagem revisada para público não jurídico; termos de pesquisa e referências legais preservados. Revisar visualmente a versão 3 após baixar.
## Publicação condicionada à aprovação
- Confirmar inscrição ativa, ausência de incompatibilidade/impedimento (Lei 8.906/94, arts. 27–30), denominação profissional e títulos. CED art. 44 §2º e art. 46 justificam retirada de cargos atuais/pretéritos da publicidade; não implicam conclusão sobre a situação profissional.
- Confirmar domínio definitivo, canais, política real de retenção, fornecedores e tratamentos de dados. Não há GA4, Ads ou GTM ativos nesta proposta. Web3Forms substituído por contato direto; validar eventual dependência de campanhas antes de merge. Não testar enviando dados reais.
- Confirmar aprovação editorial pelo titular e exatidão das fontes. Não publicar sem revisão do responsável. Nenhum conteúdo usa casos reais de clientes.
- Referências: https://www.oab.org.br/leisnormas/legislacao/provimentos/205-2021 ; https://www.oab.org.br/leisnormas/legislacao/resolucoes/02-2015 ; https://planalto.gov.br/ccivil_03/leis/l8906.htm ; https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_orientativo_cookies_e_protecao_de_dados_pessoais
## Homologação visual local (Windows)
1. Baixe o ZIP da branch otimizacao-seo (não main) e extraia.
2. Abra PowerShell na pasta extraída que contém index.html. Execute: py -m http.server 8000 --bind 127.0.0.1
3. Abra http://127.0.0.1:8000/ no navegador. Não abra HTML por file://, pois há caminhos absolutos.
4. Teste desktop e celular pelo F12, Ctrl+Shift+M: 360, 390, 768 e 1440 px. Confira menu, teclado/Tab/Escape, contraste, rolagem, fotos, botões, páginas, fontes e links. Não envie mensagens nem faça ligações durante teste.
5. Execute Lighthouse para mobile e desktop no navegador, e confira console/rede. Resultados precisam ser aferidos, não presumidos.
6. Após aprovação e merge autorizado, testar URLs publicadas e enviar sitemap no Search Console. Registrar métricas. A indexação não é garantida.

## Testes automatizados da versão de homologação
- Corrigidos os riscos de menu sobreposto, fotografia oculta no celular, contraste do rodapé e quebras de conteúdo em telas estreitas.
- `tools/homologacao.py` verifica as 18 URLs do sitemap em quatro resoluções (72 combinações), bloqueia requisições externas e salva capturas e relatório. Nenhum contato real é enviado.
- Workflow de teste restrito à branch otimizacao-seo, sem permissões de publicação, produz relatórios de navegador e Lighthouse. Confirmar execução e resultados em Actions; a criação do workflow não significa aprovação.
- Para rodar localmente: `py -m pip install playwright==1.52.0`, `py -m playwright install chromium`, `py tools/homologacao.py`. Capturas e relatório em relatorio-homologacao/. Não adicionar esses arquivos de saída ao site.

## Versão 5 — identidade clara
- Marfim #FAF8F3, azul-petróleo #203B50, dourado #856526, grafite #25313B, texto secundário #475569. Georgia nos títulos e fontes de sistema no corpo, sem downloads de fontes.
- Home: serviços antes da biografia, currículo integral preservado, identificação junto à fotografia original, novos ícones SVG, etapa de atendimento, botões claros, sem promessas. Foto sem filtro escuro e com cantos arredondados.
- O CSS compartilhado aplica a nova identidade às páginas internas. Logo positiva na home, logo original preservada nos arquivos e metadados. A foto original JPEG (~91 KiB) permanece até conversão WebP verificável; não inventar fotografia nem referência a arquivo inexistente.
- Workflow fixado em Ubuntu 24.04, após falha de suporte do Playwright no Ubuntu 26.04. Testar novamente e conferir capturas. Não publicar antes de aprovação.

- Imagens originais convertidas para WebP: retrato-480.webp (13492 bytes), retrato-800.webp (33006 bytes), logo-claro.webp (13420 bytes), logo-dourado.webp (27616 bytes). Fotografias originais preservadas. Logo positiva comum às páginas, dourada no rodapé; sem manipulação de aparência do retrato. Identificação profissional antecipada no celular e barra de WhatsApp oculta quando o botão principal estiver visível.
