# Revisão antes de publicar

- Branch de trabalho: otimizacao-seo. Não publicar sem aprovação.
- URL de referência: https://achilesmeloadvocacia.github.io/. Confirmar que não existe domínio próprio ativo preferencial.
- A página de teste foi substituída por página noindex; não bloqueada no robots.txt para permitir leitura da diretiva.
- Formulários Web3Forms e tags GTM/Ads das landing pages foram retirados nesta proposta em favor de links diretos. Validar se há campanhas ou fluxos ativos dependentes deles antes do merge.
- Os eventos whatsapp_click e phone_click são preparados localmente, sem transmissão. Para mensuração real, confirmar ID GA4, estratégia de consentimento, política e configurações de eventos; não inserir identificadores fictícios.
- Confirmar fatos biográficos, inscrição, escopo geográfico e adequação ética; validar conteúdo jurídico e política de privacidade com o responsável. Revisar política de retenção e fornecedores reais.
- Conferir visual em celular e desktop, links de contato, status HTTP e Lighthouse após preview. Não enviar dados reais em testes.
- Após publicação, verificar Search Console, enviar sitemap.xml, inspecionar URLs e solicitar indexação. Usar UTM no link do perfil Google, se desejado.
