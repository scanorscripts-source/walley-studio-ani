# Walley Studio Ani

Plataforma web responsiva para criação de vídeos narrativos animados em 2.5D híbrido.

**Estado:** Fase 1 — fundação inicial. O primeiro incremento entrega a base web e a gestão local de projetos. Motor 2.5D, personagens, IA, áudio e renderização serão construídos em etapas independentes.

## Objetivo

Permitir que qualquer pessoa crie histórias animadas combinando personagens 2D articulados, ativos 3D, cenários com profundidade, planejamento assistido por IA, áudio e legendas sincronizadas, com exportação MP4.

## Decisões confirmadas

- Nome oficial: Walley Studio Ani.
- Visual 2.5D híbrido: personagens 2D em camadas e elementos 3D.
- Criação de personagens manual e assistida por IA.
- Interface responsiva para Android e desktop.
- IA gera planos JSON validados; nunca executa código arbitrário.
- Armazenamento híbrido local e nuvem.
- Produto planejado para público; repositório privado.
- Prioridade para opções gratuitas/freemium. Nenhum gasto sem aprovação.

## Stack inicial

- React + TypeScript + Vite.
- CSS responsivo sem dependência de UI pesada.
- IndexedDB para projetos locais.
- Three.js, backend, autenticação e serviços de nuvem serão introduzidos somente quando suas fases começarem.

## Começar localmente

Requisitos: Node.js LTS e npm.

```bash
npm install
npm run dev
```

Verificações:

```bash
npm test -- --run
npm run typecheck
npm run build
```

## Fases

1. Fundação responsiva e gestão de projetos.
2. Motor de composição 2.5D.
3. Personagens, rigs e movimentos.
4. Biblioteca de 100+ cenários.
5. Planejador IA e continuidade.
6. Áudio, voz e legendas.
7. Renderização e exportação MP4.
8. Autenticação, administração e lançamento público.

## Regras de engenharia

- Trabalhar somente neste repositório.
- Não ativar serviços pagos sem aprovação explícita.
- Proteger segredos no backend.
- Validar entradas e saídas da IA.
- Não executar código produzido pela IA.
- Testar em dispositivos móveis e desktop.
- Não apresentar recursos ainda não implementados como se estivessem prontos.

## Documentação

Consulte `docs/` para arquitetura, decisões, roadmap, segurança e contratos planejados.
