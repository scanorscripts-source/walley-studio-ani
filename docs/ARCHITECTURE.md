# Arquitetura do Walley Studio Ani

## Estado
Documento de arquitetura inicial. Tecnologias futuras são propostas, não integrações já ativas.

## Fase 1 entregue nesta branch
- React + TypeScript + Vite.
- Dashboard responsivo.
- Criação, abertura e exclusão de projetos.
- Persistência local com IndexedDB e fallback para localStorage.
- Editor inicial de título e texto da história.

## Fase 2 — protótipo inicial do compositor
- Three.js é carregado no componente de composição, sem serviço externo.
- A cena de demonstração usa geometria procedural local: fundo, terreno em profundidades distintas, árvores, iluminação e personagem articulado por meshes.
- Câmera perspectiva e ortográfica são selecionáveis; a distância é limitada por função de domínio testada.
- Parallax responde ao ponteiro e pode ser desativado.
- O renderer usa pixel ratio limitado, tamanho responsivo e libera geometrias, materiais e contexto ao desmontar.
- Se WebGL não estiver disponível, a interface mostra uma mensagem de fallback em vez de interromper o editor.

## Arquitetura alvo
1. **Web app:** experiência, editor, biblioteca e painel.
2. **Domínio:** projetos, cenas, personagens, timeline, áudio e legendas.
3. **Motor 2.5D:** composição de camadas, câmera, profundidade e animação.
4. **Planejador IA:** converte briefing em plano JSON validado.
5. **API:** autenticação, autorização, cotas e integrações.
6. **Mídia/render:** armazenamento de arquivos e renderer isolado.

## Tecnologias propostas por fase
- React, TypeScript e Vite no frontend.
- Three.js para objetos e composição 3D.
- Sistema próprio de rig 2D; Skeleton/AnimationMixer para 3D.
- Zustand quando o estado compartilhado do editor justificar.
- React Flow para visualização de workflows, não execução de código arbitrário.
- IndexedDB para rascunhos e cache local.
- Cloudflare Pages/Workers/R2 e Supabase sujeitos a validação de preço e limites.
- Renderer Linux separado com Chromium e FFmpeg; Workers não devem renderizar vídeos longos.

## Regras de arquitetura
- Manter domínio independente de provedores externos.
- Validar todos os dados que cruzam limites entre módulos.
- Versionar contratos de projeto e planos de cena.
- Tratar saídas de IA como dados não confiáveis.
- Não guardar segredos no frontend.
- Fazer renderização pesada fora do navegador e fora de Workers.
- Preservar compatibilidade mobile e recuperação de rascunhos.

## Fluxo futuro
Briefing → planejamento IA → validação do plano → storyboard editável → composição 2.5D → revisão → fila de render → MP4.

## Decisões ainda pendentes
Renderer/fila de baixo custo, formatos de ativos, colaboração, limites de projetos e provedores de IA.
