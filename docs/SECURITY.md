# Requisitos de segurança

## Princípios
- Nunca colocar API keys, tokens ou credenciais no frontend ou no Git.
- Validar entradas no cliente e novamente no backend.
- Tratar textos e saídas da IA como dados não confiáveis.
- Não executar código gerado por IA.
- Aplicar autorização por usuário em todas as operações privadas.
- Limitar tamanho, tipo e frequência de uploads e requisições.
- Registrar eventos administrativos sem gravar segredos.

## Armazenamento local atual
A Fase 1 armazena rascunhos no navegador (IndexedDB; localStorage como fallback). Esses dados:
- ficam neste dispositivo e perfil de navegador;
- não são sincronizados nem protegidos por autenticação nesta versão;
- podem ser apagados pelo usuário ao limpar os dados do navegador;
- não devem ser considerados backup seguro.

## Requisitos para backend futuro
- Autenticação e autorização server-side.
- Row Level Security no banco.
- URLs assinadas e temporárias para mídia privada.
- Rate limiting, cotas e proteção contra abuso.
- Segredos em ambiente seguro do backend.
- Política de retenção, exportação e exclusão de dados.
- Auditoria de operações administrativas.

## Antes de lançamento público
Executar revisão de ameaças, dependências, permissões, privacidade e custos. A versão atual é uma fundação pré-alfa, não um serviço pronto para produção.
