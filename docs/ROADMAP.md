# Roadmap

## Fase 0 — Planejamento
- [x] Registrar visão, decisões e arquitetura inicial.
- [x] Criar tarefas de planejamento no GitHub.
- [ ] Revisar custos e contratos antes das integrações externas.

## Fase 1 — Fundação web
- [x] Criar aplicação React + TypeScript + Vite.
- [x] Criar dashboard responsivo inicial.
- [x] Criar e abrir projetos.
- [x] Persistir projetos localmente com IndexedDB e fallback local.
- [x] Criar editor inicial de título e história.
- [x] Executar typecheck/build e testes no CI do GitHub.
- [ ] Validar visualmente em Android e desktop.
- [x] Adicionar testes automatizados para persistência e configuração de cena.

**Aceite:** usuário cria projeto, escreve uma história, salva, atualiza a página e reabre o conteúdo; layout utilizável em telas pequenas.

## Fase 2 — Motor 2.5D
- [x] Criar protótipo Three.js com camadas de cenário e personagem 3D procedural.
- [x] Implementar câmera perspectiva/ortográfica e controle limitado de profundidade.
- [x] Implementar parallax opcional, iluminação e resize responsivo.
- [x] Definir testes unitários para limites de câmera e cálculo de parallax.
- [ ] Validar visualmente em Android e desktop.
- [x] Implementar timeline inicial de 10 segundos com play/pause e scrubber.
- [x] Sincronizar o playhead com movimento procedural do personagem sem recriar o contexto WebGL.
- [x] Adicionar testes para limites de tempo, formatação e trajetória do personagem.
- [ ] Implementar trilhas editáveis, múltiplos clipes e pré-visualização adaptativa.

## Fase 3 — Personagens
- [x] Protótipo de personagem com hierarquia de partes e identificadores estáveis para cabeça, cabelo, olhos, tronco, braços, mãos e pernas.
- [x] Seleção de partes no inspetor e seleção por clique no personagem.
- [x] Arrastar o personagem pela área de cena, preservando o deslocamento ao percorrer a timeline.\n- [ ] Criação manual e assistida por IA.
- [x] Trilhas de animação independentes por parte, com quadros-chave de rotação e interpolação linear.
- [x] Persistência dos quadros-chave dentro do projeto (IndexedDB com fallback local).\n- [ ] Rig 2D e 3D.
- [ ] Perfis de proporção e identidade persistente.
- [ ] Biblioteca de movimentos.

## Fase 4 — Cenários
- [x] Predefinições visuais de ambiente para manhã, tarde, pôr do sol e noite, com ajuste de céu, névoa, terreno e iluminação.\n- [ ] Catálogo e filtros.
- [ ] Ativos com metadados, pontos de posicionamento e licença.
- [ ] Expansão até 100+ cenários.

## Fase 5 — Planejador IA
- [ ] Briefing para storyboard.
- [ ] JSON Schema versionado e catálogo de ações.
- [ ] Continuidade e validação.

## Fase 6 — Áudio e legendas
- [ ] Importação de áudio e voz por adaptador.
- [ ] Sincronização de falas e legendas HTML.

## Fase 7 — Renderização
- [ ] Fila e renderer Linux isolado.
- [ ] MP4 H.264/AAC, status e cancelamento.

## Fase 8 — Plataforma pública
- [ ] Cadastro, autenticação, RLS e storage privado.
- [ ] Painel administrativo, cotas, métricas e auditoria.
- [ ] Privacidade, termos e exclusão de dados.

Nenhuma fase posterior deve ser marcada como concluída antes de implementação e verificação.
