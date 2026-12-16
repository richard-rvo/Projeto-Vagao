---
name: Reparo do Vagão
description: Acompanhamento do reparo de chapas; menos é mais.
colors:
  ink: "#2B2B2B"
  muted: "#5A5A5A"
  line: "#D9D9D9"
  surface: "#F5F5F5"
  background: "#FFFFFF"
  vagao-01: "#A62478"
  vagao-02: "#FF6A2B"
  vagao-02-ink: "#B4461A"
  atrasado: "#C81E2E"
  em-andamento: "#E09A00"
  trocada: "#7A8794"
  reparada: "#A6A6A6"
  substituida: "#3F464D"
typography:
  headline:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
  body:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "4px"
  md: "8px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "36px"
---

## Overview

Folha de acompanhamento sobre fundo branco. A informação aparece uma vez; o estado do reparo se lê
antes de rolar. Sem cartões: as seções se separam por espaço e por uma linha fina.

## Colors

Cada vagão tem uma cor (magenta no 01, laranja no 02), usada no título, no toggle, nas barras e na
curva real. Vermelho só para atraso. As cores de status das chapas valem no mapa e no 3D.
Texto sobre branco em laranja usa `vagao-02-ink`, pelo contraste.

## Typography

Montserrat em tudo, números tabulares. Título de página 32px/800; título de seção 17px/700.

## Layout

Barra de ícones estreita à esquerda (embaixo no celular), com o nome de cada item ao passar o mouse;
marca no topo e autoria (RV) no pé. Report em duas colunas acima
de 1100px. Seções separadas por 36px.

## Components

- **Toggle de vagão:** pílula; a opção ativa usa a cor do vagão.
- **Faixa de situação:** valores lado a lado, separados por linhas verticais.
- **Barra de fase:** trilho claro na cor do vagão, preenchido pelo concluído, com marca de hoje.
- **Tabela diária:** campos sem borda até o foco ou o mouse; hoje destacado.

## Do's and Don'ts

- Não criar cartões de indicador nem repetir o mesmo número em dois lugares.
- Não mudar a aparência da cena 3D.
