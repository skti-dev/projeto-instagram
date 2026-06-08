# Geração do Perfil de Comunicação do Skti

## Tarefas


### Fase 1: obtenção dos dados

- [x] Obter uma lista de vídeos da conta @skti.z usando o MCP C:\Users\User\Desktop\Projects\projeto-instagram\resources\mcps\instagram-lista-videos
  - Evidência (2026-06-06 21:30): lista gerada via método `browser` em `resources/videos/skti.z/lista.csv` — 4 vídeos no arquivo (21 mídias varridas, 0 erros).
- [x] Obter os 3 melhores vídeos do instagram da conta @skti.z usando o MCP C:\Users\User\Desktop\Projects\projeto-instagram\resources\mcps\instagram-top-videos-download
  - Evidência (2026-06-06 21:31): 3 vídeos selecionados por curtidas em `resources/videos/skti.z/` — `1_Cg-lENmIXXC.mp4` (110 curtidas), `2_CeFEHi7K3-Y.mp4` (30), `3_Cfo9h6pKjcy.mp4` (27). 0 erros.
- [x] Transcrever os vídeos usando o MCP C:\Users\User\Desktop\Projects\projeto-instagram\resources\mcps\video-transcricao
  - Evidência (2026-06-06 21:32): transcrição pulada por decisão do usuário; os `.txt` já existem em `resources/videos/skti.z/` (`1_Cg-lENmIXXC.txt`, `2_CeFEHi7K3-Y.txt`, `3_Cfo9h6pKjcy.txt`) e serão usados na Fase 2.

### Fase 2: análise das transcrições

- [x] Dentro da pasta das transcrições, executar a skill C:\Users\User\Desktop\Projects\projeto-instagram\.claude\skills\ig-analise-ganchos e criar um arquivo para armazenar o resultado da análise em `ig_analise_ganchos.md`
  - Evidência (2026-06-06 21:33): skill executada (lente `ig-contexto` lida antes) sobre as 3 transcrições; resultado salvo em `resources/videos/skti.z/ig_analise_ganchos.md`.
- [x] Dentro da pasta das transcrições, executar a skill C:\Users\User\Desktop\Projects\projeto-instagram\.claude\skills\ig-analise-retencao e criar um arquivo para armazenar o resultado da análise em `ig_analise_retencao.md`
  - Evidência (2026-06-06 21:34): skill executada sobre as 3 transcrições; resultado salvo em `resources/videos/skti.z/ig_analise_retencao.md`.
- [x] Dentro da pasta das transcrições, executar a skill C:\Users\User\Desktop\Projects\projeto-instagram\.claude\skills\ig-analise-storytelling e criar um arquivo para armazenar o resultado da análise em `ig_analise_storytelling.md`
  - Evidência (2026-06-06 21:35): skill executada sobre as 3 transcrições; resultado salvo em `resources/videos/skti.z/ig_analise_storytelling.md`.
- [x] Dentro da pasta das transcrições, executar a skill C:\Users\User\Desktop\Projects\projeto-instagram\.claude\skills\ig-analise-vocabulario e criar um arquivo para armazenar o resultado da análise em `ig_analise_vocabulario.md`
  - Evidência (2026-06-06 21:36): skill executada sobre as 3 transcrições (corpus único); resultado salvo em `resources/videos/skti.z/ig_analise_vocabulario.md`.
- [x] Gere o arquivo final de perfil de comunicação usando a skill C:\Users\User\Desktop\Projects\projeto-instagram\.claude\skills\ig-perfil-comunicacao com bases nas análises anteriores.
  - Evidência (2026-06-06 21:37): skill executada (Caminho A — análises prontas) consolidando as 4 análises; perfil prescritivo e autossuficiente salvo em `resources/videos/skti.z/perfil-comunicacao-skti.md`.
