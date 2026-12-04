# 🤾 Handebol Trainee — Jogos de Goleiro com Visão Computacional

Conjunto de **4 jogos educativos interativos** para treino de goleiro de handebol usando **webcam** (rastreamento corporal em tempo real no navegador) ou **mouse** para testes.

## 🎮 Jogos Disponíveis

1. **🧱 Goleiro Paredão** (`goleiro_paredao.html`)
   - Grade `6×4` dentro do gol. Alcance o setor verde com a **mão** (em cima/meio) ou **pé** (embaixo/meio para bônus), com alternância automática de lado.
2. **🏃 Goleiro Movimentação** (`goleiro_movimentacao.html`)
   - **5 atacantes** ao redor da área trocam passes. Acompanhe o jogador com a bola (verde) fechando o ângulo na faixa do gol e defenda o arremesso.
3. **⚡ Posição & Defesa** (`goleiro_posicao_defesa.html`)
   - Desloque para o canto verde, defenda o arremesso e retorne ao centro do gol para se reposicionar por lances.
4. **🧤 Defesa Sete Metros** (`defesa_sete_metros.html`)
   - Duelo direto de goleiro na linha de 7 metros contra arremessos da máquina.

## 🏆 Formatos, Dificuldades e Ranking Top 5

Todos os 4 jogos são **independentes** (podem ser abertos direto pelo arquivo) e compartilham os mesmos formatos e dificuldades:

- **Dificuldades:** `Fácil`, `Médio` e `Difícil`
- **Formatos:**
  - `🎯 Lances`: `5`, `10`, `15`, `30`
  - `⏱️ Tempo`: `30s`, `60s`, `90s`, `120s`
  - `❤️ Vidas` (Sobrevivência): `1`, `3`, `5`, `10` vidas (acelerando progressivamente)
  - `♾️ Livre`: treino livre sem ranking
- **Ranking Top 5 (`ranking_system.js`):**
  - Salvo localmente por `(jogo, dificuldade, formato)` no `localStorage`.
  - Exige desempenho mínimo (**≥ 50% de defesas** nos modos por lances/tempo, ou mínimo de defesas no modo vidas) e superar o 5º colocado quando a lista está cheia.
  - **Modo Professor:** protegido por senha (padrão `1234`, alterável na interface), permite **editar nomes**, **apagar registros**, **limpar categoria** e **exportar/importar backup `.json`**.

## 📷 Captura, Áudio e Projetor

- **Rastreamento (`pose_tracker.js`):** usa `@mediapipe/pose` (cabeça + corpo inteiro, sem modelos pesados de mãos/rosto), **One Euro Filter**, trava anti-borrão (~120 ms), descarte de frames repetidos e seletor **`⚡ Rápido`** / **`🎯 Preciso`**.
- **Áudio (`sound_system.js`):** efeitos via Web Audio API (apito, defesa, gol e recorde) com botão `🔊/🔇`.
- **Projetor:** botão **`⛶ Tela Cheia`** e **3 temas** (`🌙 Escuro`, `☀️ Clara` com quadra olímpica de alto contraste, e `🏟️ Azul`).

## 📁 Estrutura do Projeto

### Arquivos de Produção (para subir no site)
- `index.html` — Capa de entrada dos 4 jogos
- `goleiro_paredao.html`
- `goleiro_movimentacao.html`
- `goleiro_posicao_defesa.html`
- `defesa_sete_metros.html`
- `pose_tracker.js`
- `ranking_system.js`
- `sound_system.js`

### Backups Históricos (mantidos apenas no repositório)
- `* - antigo.html` — Versões anteriores preservadas para referência.

## 🚀 Como Rodar Localmente e Publicar

- **Webcam:** exige contexto seguro (`https://` ou `http://localhost`). Em `file://`, o jogo funciona com **Mouse**.
- **Servidor local rápido (Python):**
  ```bash
  python -m http.server 8000
  ```
  Depois acesse `http://localhost:8000`.
- **Gerar pasta limpa para o site:** dê um duplo clique em `gerar_versao_site.bat`. Ele cria a pasta `dist_site/` contendo **apenas os 8 arquivos de produção** prontos para enviar à sua hospedagem.
