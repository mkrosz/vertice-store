# Vértice — Plano do site (loja virtual 3D)

> **Documento vivo.** Este arquivo é a fonte da verdade do projeto. Toda sessão começa lendo-o e termina atualizando a seção **Progresso**. Se a conversa for limpa ou compactada, é daqui que se retoma.

---

## 1. Objetivo

Uma loja virtual completa da **Vértice** (marca fictícia de tênis de corrida), com nível de experiência de sites premiados no Awwwards e de páginas de produto da Apple:

- **Home** com hero 3D interativo do tênis, que impressiona mas **não entrega tudo**.
- **Site completo de loja:** catálogo, páginas de produto, coleções, sobre a marca, carrinho e checkout simulado.
- **Página especial do produto herói (Ápice 01):** é onde a experiência explode, com rolagem cinematográfica, tênis se desmontando em camadas, configurador de cores, troca de cenário, números técnicos animados e transições de câmera.

Identidade visual já pronta em `brand/` (ver `brand/brandbook.html` e `brand/tokens.css`).

---

## 2. Stack

| Camada | Ferramenta | Para quê |
|---|---|---|
| Build | **Vite** (multipágina) + TypeScript | Dev server rápido, uma entrada HTML por página |
| 3D | **Three.js** | Tênis, cenas, materiais, pós-processamento |
| Animação | **GSAP** + ScrollTrigger + SplitText | Timelines, rolagem com cenas presas, texto montado letra a letra |
| Rolagem suave | **Lenis** | Rolagem amanteigada, sincronizada com o ScrollTrigger |
| Shaders 2D | **Paper Shaders** (`@paper-design/shaders`, versão vanilla) | Fundos vivos: gradientes com grão, distorção, pontilhado (dithering), metaballs |
| Assets | **Poly Haven** (CC0) | HDRIs de iluminação, texturas PBR (asfalto, concreto, tecido, metal perfurado) e modelos, se houver |
| Transições | View Transitions API + GSAP | Troca de página sem tela branca |
| Estado | `localStorage` | Carrinho, favoritos, cor escolhida no configurador |

Sem framework de UI: componentes em TS puro (Web Components leves quando fizer sentido). Isso mantém o Three.js e o GSAP no controle total da página.

---

## 3. Estrutura do projeto

```
vertice-store/
├─ PLANO.md                 ← este arquivo
├─ CLAUDE.md                ← instruções para retomar
├─ brand/                   ← identidade visual (pronta)
└─ site/
   ├─ index.html            ← Home
   ├─ loja/index.html       ← Catálogo
   ├─ produto/index.html    ← Página de produto padrão (?id=)
   ├─ apice/index.html      ← Produto herói (experiência especial)
   ├─ marca/index.html      ← Sobre / manifesto
   ├─ carrinho/index.html   ← Carrinho + checkout simulado
   ├─ public/
   │  ├─ hdri/              ← HDRIs do Poly Haven (.hdr / .exr, 1k–2k)
   │  ├─ textures/          ← Texturas PBR do Poly Haven
   │  ├─ models/            ← GLB do tênis (+ versões em camadas)
   │  ├─ img/               ← Imagens da marca (de brand/ai)
   │  └─ fonts/
   └─ src/
      ├─ main.ts            ← Inicialização comum (Lenis, cursor, nav, transições)
      ├─ styles/            ← tokens.css, base, componentes
      ├─ three/             ← cena base, carregador do tênis, materiais, pós-processamento
      ├─ shaders/           ← montagens de Paper Shaders
      ├─ anim/              ← timelines GSAP reutilizáveis
      ├─ components/        ← nav, card de produto, carrinho lateral, cursor
      ├─ data/products.ts   ← catálogo
      └─ pages/             ← lógica de cada página
```

---

## 4. Páginas

### 4.1 Home (`/`)
- **Hero 3D:** o Ápice 01 flutua no centro sobre um fundo vivo de Paper Shaders (gradiente com grão em Asfalto e Brasa). Ele gira levemente seguindo o mouse (inércia, com GSAP quickTo) e pode ser arrastado para girar 360°. Ao passar o mouse, a entressola brilha e surgem partículas finas.
- Título "VÁ AO VÉRTICE." montado letra a letra (SplitText), com a inclinação de 15°.
- Ao rolar, o tênis encolhe e "estaciona" num card. É a ponte para a próxima seção, **sem revelar a vista explodida** (essa fica guardada para a página do herói).
- **Seções seguintes:**
  1. Faixa de lançamento: "Ápice 01: conheça" → leva para `/apice`.
  2. Trilho horizontal de produtos (cards com mini render 3D ao passar o mouse).
  3. Coleções: Estrada, Pista, Trilha e Dia a dia, em blocos com imagem e corte inclinado.
  4. Manifesto curto com texto revelado na rolagem.
  5. Campanha "Sem linha de chegada" (foto da corredora com parallax).
  6. Newsletter + rodapé.

### 4.2 Loja / Catálogo (`/loja`)
- Grade de produtos com filtros (categoria, tamanho, cor, preço) e ordenação, com animação FLIP (GSAP Flip) ao filtrar.
- Cards: foto (render do 3D com a cor do produto), selo inclinado (Novo, Carbono, −20%) e troca de cor ao passar o mouse.
- Fundo sutil de Paper Shaders (pontilhado) no cabeçalho da página.

### 4.3 Produto padrão (`/produto?id=`)
- Visualizador 3D simples (girar e dar zoom) + galeria.
- Seletor de cor (troca o material ao vivo), seletor de tamanho, adicionar ao carrinho (o tênis "voa" até o ícone do carrinho).
- Especificações, avaliações fictícias rotuladas como exemplo e "complete o visual".

### 4.4 Produto herói: Ápice 01 (`/apice`) ⭐
A experiência principal, toda guiada pela rolagem (ScrollTrigger com cenas presas). Capítulos:

1. **Abertura:** tela preta, o símbolo Λ se desenha e se parte em dois, revelando o tênis sob um único feixe de luz. Título gigante.
2. **Giro de apresentação:** a câmera orbita o tênis enquanto o texto entra pelos lados.
3. **Anatomia (vista explodida):** o tênis se desmonta em camadas (solado, entressola, placa de carbono, cabedal e palmilha), cada uma com um rótulo e um número técnico que conta até o valor (82% de retorno de energia, 198 g, 8 mm de drop).
4. **A espuma:** close na entressola; um shader de deformação mostra a compressão e o retorno da pisada.
5. **Placa de carbono:** raio-X; o cabedal fica translúcido (material de vidro/fresnel) e revela a placa.
6. **Configurador:** escolha as cores do cabedal, da entressola e do detalhe com transição de material. A combinação é salva e levada para o carrinho.
7. **Corrida noturna:** o cenário troca para uma cidade à noite (HDRI noturno do Poly Haven + asfalto molhado com reflexo). O tênis "corre" numa esteira de luz com bloom.
8. **Comparativo e números finais:** Ápice 01 contra a média do mercado, em barras animadas.
9. **Compra:** preço, tamanhos e CTA "Comprar agora" com botão magnético.

Referências de linguagem: páginas de produto da Apple (cenas presas, texto que surge com a rolagem) e vencedores do Awwwards (transições de câmera contínuas, cursor customizado, microinterações).

### 4.5 Marca (`/marca`)
- Manifesto, símbolo, a história do "Arranque", a loja conceito (átrio de metal perfurado) e a fotografia de campanha.
- Fundo em Paper Shaders com metal perfurado animado, que remete à loja.

### 4.6 Carrinho (`/carrinho`) + carrinho lateral
- Carrinho lateral (drawer) acessível de qualquer página; página completa com resumo.
- **Checkout simulado:** formulário de exemplo que **não coleta dados reais e não processa pagamento**, com aviso claro de projeto de portfólio.

### 4.7 Elementos globais
- Navegação fixa com o símbolo, links (Loja, Ápice 01, Coleções, Marca) e o carrinho com contador.
- Cursor customizado (círculo que vira "Arraste" sobre o 3D e "Ver" sobre cards).
- Transições de página: cortina inclinada a 15° em Brasa.
- Preloader com o símbolo se montando e o contador de carregamento real dos assets.

---

## 5. Assets

### 5.1 Modelo 3D do tênis — ⚠️ decisão pendente
Este é o ponto que mais afeta a qualidade. Opções:

| Opção | Prós | Contras |
|---|---|---|
| **A. Modelo procedural em Three.js** (perfil da sola extrudado, com o corte de 15°, e cabedal esculpido em geometria) | Totalmente nosso, fácil de separar em camadas para a vista explodida, leve | Mais estilizado, menos realista |
| **B. GLB gratuito (Sketchfab, CC-BY) recolorido** | Realismo imediato | Exige atribuição; separar em camadas pode ser difícil; o design pode lembrar outra marca |
| **C. Modelar no Blender** (por você ou com ajuda) | O melhor resultado; camadas perfeitas | Leva tempo |

**Recomendação:** começar com a **A**, com a arquitetura pronta para trocar por um GLB depois (o carregador aceita os dois). O Poly Haven fornece iluminação (HDRI) e texturas (malha/knit, borracha, fibra de carbono).

### 5.2 Poly Haven (CC0)
- **HDRIs:** um de estúdio neutro (hero e produto) e um de cidade à noite (capítulo da corrida noturna).
- **Texturas:** tecido/malha (cabedal), borracha (solado), asfalto molhado (chão da corrida), concreto (fundos), metal perfurado (página da marca).
- Baixar em 1k–2k, converter para KTX2/WebP quando possível.

### 5.3 Paper Shaders (uso previsto)
- `GrainGradient` / `MeshGradient`: fundo do hero (Asfalto, Brasa e Grafite).
- `Dithering`: cabeçalhos de páginas internas.
- `Warp` / `Swirl`: transições e o capítulo da espuma.
- `PerlinNoise` / `DotOrbit`: texturas animadas sutis em cards e na página da marca.

### 5.4 Imagens
Vêm de `brand/ai/` (tênis, campanha, explodida, embalagem, loja). Os renders de catálogo são gerados **ao vivo pelo próprio 3D** em cada cor, sem precisar gerar novas imagens nem gastar créditos.

---

## 6. Catálogo (dados fictícios)

| ID | Produto | Categoria | Preço |
|---|---|---|---|
| apice-01 | Vértice Ápice 01 (herói, placa de carbono) | Estrada / Performance | R$ 1.199,90 |
| pico-02 | Vértice Pico 02 | Estrada / Dia a dia | R$ 799,90 |
| arranque | Vértice Arranque | Pista / Velocidade | R$ 999,90 |
| cume-trail | Vértice Cume Trail | Trilha | R$ 899,90 |
| base | Vértice Base | Dia a dia | R$ 549,90 |
| + vestuário | Camiseta, shorts, meia, boné | Acessórios | R$ 79–299 |

Cada tênis tem de 3 a 4 cores definidas pelos tokens (Asfalto/Brasa, Giz/Lima, total black, edição Pista).

---

## 7. Qualidade, desempenho e acessibilidade
- Meta: 60 fps no desktop e uma experiência leve no celular (menos partículas, sombras simples, DPR limitado a 1,5).
- `prefers-reduced-motion`: troca as cenas presas por transições simples de opacidade.
- Carregamento: modelos e HDRIs comprimidos (Draco/Meshopt, KTX2); carregar só o que a página usa.
- Tudo navegável por teclado; foco visível; textos alternativos.
- Verificação: Playwright para screenshots em vários pontos da rolagem (desktop e 375 px) e o console sem erros.

---

## 8. Fases

- [x] **Fase 0 — Base:** Vite multipágina, tokens, fontes, Lenis + GSAP, nav, cursor, transições, preloader.
- [x] **Fase 1 — Núcleo 3D:** cena base, iluminação com HDRI do Poly Haven, modelo do tênis (decisão 5.1), materiais em camadas, troca de cor.
- [x] **Fase 2 — Home:** hero 3D com fundo de Paper Shaders e interações; seções da home.
- [x] **Fase 3 — Loja:** catálogo por seção com Flip, produto padrão com visualizador 3D, sacola lateral e página da sacola com checkout simulado (concluída em 2026-12-19).
- [x] **Fase 4 — Ápice 01:** os 9 capítulos da experiência especial (concluída em 2026-12-19).
- [x] **Fase 5 — Marca + polimento:** página da marca, sacola lateral acessível, tênis com física e ÁPICE com efeito na Home, bundle sob demanda, acessibilidade de todas as páginas, movimento reduzido testado no navegador e revisão final (concluída em 2026-12-19).

---

## 9. Decisões tomadas
- 2026-12-18 — Identidade: símbolo "O Arranque" (Λ partido), paleta Asfalto/Giz/Brasa/Lima/Grafite/Concreto, Archivo condensada Black + Inter, inclinação de 15°.
- 2026-12-18 — Imagens: o Weave tem só 2 gerações grátis do Nano Banana 3 (já usadas). **Não assinar plano pago.** Usar o Nano Banana 2 via Figma (créditos de IA do Figma) se precisar de mais imagens.
- 2026-12-18 — Logos em imagens geradas: nunca deixar a IA desenhar a logo; aplicar o SVG oficial por cima (ver `brand/ai/embalagem.png`).
- 2026-12-18 — Stack: Three.js, GSAP, Poly Haven e Paper Shaders (pedido do usuário).
- 2026-12-18 — **Modelo do tênis: opção A, procedural em Three.js** (escolha do usuário). Arquitetura em `site/src/three/shoe.ts`, com camadas separadas (solado, entressola, placa, palmilha, cabedal) e troca de cor ao vivo.
- 2026-12-18 — Poly Haven: HDRIs `studio_small_09` (estúdio) e `shanghai_bund` (cidade à noite); texturas `knitted_fleece` (cabedal), `rubberized_track` (solado), `asphalt_02` (chão da corrida). Em `site/public/`.
- 2026-12-18 — Versões: three 0.187, gsap 3.15 (SplitText e Flip inclusos), lenis 1.3, @paper-design/shaders 0.0.84 (vanilla, `ShaderMount`), vite 8.

- 2026-12-19 — **Site no Figma:** arquivo "Vértice Store — Site" (https://www.figma.com/design/oPEzVLUup0wZ2375UZi4M9), no time pessoal (Starter). Páginas: Design System, Site — Desktop, Assets. Variáveis `cor/*`, `espaco/*`, `raio/padrao` e estilos de texto (Display/XXL…XS com Archivo wght 900 + wdth 68, Texto, Rótulo, Preço) já criados. Imagens e logos enviados para a página Assets (renders do tênis feitos pelo `lab.html` em 4 cores + explodida + raio-X).
- 2026-12-19 — **Limite do MCP do Figma:** o plano Starter estourou o limite de chamadas do MCP. Não assinar plano pago. As telas são geradas pelo **plugin local** `figma-plugin/` (Figma Desktop → Plugins → Development → Import plugin from manifest → rodar "Vértice — Gerar site"). Rodar de novo apaga e refaz as páginas Design System e Site — Desktop.
- 2026-12-19 — **Linha da sola por modelo:** a divisão cabedal/sola deixou de ser um plano reto. `site/mascaras.html` (dev) mede, para 120 fatias de ângulo em volta do pé, a altura que separa as cores de sola e cabedal (k-means da cor da textura em cada vértice), puxada para a curva padrão `soleCurve` de `models.ts`; grava `public/models/sketchfab/soles/<id>.json` e o shader compara a altura com essa linha. Modelos sem textura ou com cores parecidas (Base, Nuvem, Mirante, Plataforma, Faixa, Quadra, Brilho, Pique, Recreio, Ápice) usam `soleCurve` medida à mão com `maskOpt.prior` alto. Depois de mexer em `soleCurve`/`maskOpt`: abrir `mascaras.html?save=1` e depois `miniaturas.html`. `soleDetail` limpa o relevo da sola (Rampa, Rabisco, Recreio). Pares (`half`) agora são separados pelo centro de cada peça solta, e não por triângulo (o Calçada perdia painéis); `islands` apaga painéis soltos, evitar.
- 2026-12-19 — **Tênis no Figma:** plugin local `figma-plugin-tenis/` monta a página "Tênis — Catálogo" (Ápice 01 com as cores da campanha + uma prancha por categoria, cada produto com todas as cores) usando as miniaturas de `site/public/thumbs/` embutidas no plugin. Depois de mudar produtos ou miniaturas: `node --experimental-strip-types figma-plugin-tenis/gerar.mjs` e rodar o plugin de novo (só refaz essa página).

- 2026-12-19 — **Modelo do tênis: muda para a opção B (GLBs do Sketchfab, licenças CC0 e CC BY)**, pedido do usuário: o procedural ficou irreal. Recolorir para mais variações e aplicar a logo Vértice. CC BY exige crédito (autor + link) no site. Evitar modelos de marcas reais (Nike, Adidas etc.).

- 2026-12-19 — Download do Sketchfab: feito pela sessão logada do usuário no navegador (Claude in Chrome), enviando para um receptor local temporário em 127.0.0.1:8765 (já desligado). Pipeline de compressão: `npx gltf-transform optimize in out --compress meshopt --texture-compress webp --texture-size 2048 --simplify-error 0.0004` (o loader precisa do `MeshoptDecoder`). Os nº 9 e 18 vêm sem textura (brancos), bons para recolorir.
- 2026-12-19 — **Herói = modelo nº 1 (Warrior), vendido como Ápice 01.** Cores: Brasa original, Giz / Lima, Noite total e **duas cores limitadas da campanha: Azul Campanha e Magenta Campanha (500 pares cada)**. Tokens novos `--vt-campanha-azul #2B4BFF` e `--vt-campanha-magenta #E5177E` (em `brand/tokens.css` e `site/src/styles/tokens.css`), só para essas cores e seus selos. No 3D o tom é mais fundo (#1238FF / #E0007A) para render igual ao token.
- 2026-12-19 — **Arquitetura dos GLBs:** `src/three/models.ts` guarda a calibragem de cada modelo (rotação, cortes, ilhas, caixas `erase` em frações do tênis, posição da `logo`). `src/three/glbshoe.ts` normaliza para o mesmo espaço do antigo procedural (L = 2,8, toe em +X, sola em y = 0), recolore por shader (relevo da textura × cor do cabedal/sola, divisão por altura), apaga marcas de terceiros com a cor do entorno e aplica o símbolo Vértice como decal nas duas laterais. Cor `original: true` mantém a textura e só troca a logo.
- 2026-12-19 — **Miniaturas estáticas:** a Loja não carrega 3D. A bancada dev `site/miniaturas.html` renderiza cada produto em cada cor e grava em `site/public/thumbs/<produto>--<cor>.webp` pelo middleware `/__thumb` (só no `vite dev`). 79 imagens, 2,1 MB. **Sempre que mudar cor, modelo ou calibragem, abrir `http://127.0.0.1:5180/miniaturas.html` para regravar.**
- 2026-12-19 — **Catálogo por seção:** 25 produtos com `category` (corrida/casual/trilha) e `gender` (feminino/masculino/unissex/infantil). Seções: Corrida, Casual, Trilha, Feminino, Masculino, Infantil; unissex aparece em Feminino e Masculino. URL `/loja/?secao=<id>`. Os nomes dos produtos são nossos; os modelos com marca real (nº 6, 12, 18, 24) tiveram a marca apagada.

- 2026-12-19 — **Produto padrão (`/produto/?id=&cor=`):** carrega só o GLB daquele produto. A miniatura estática aparece enquanto o 3D carrega. Arrastar gira (no toque, só na horizontal, para a página continuar rolando); aproximar com pinça, Ctrl + roda, duplo clique ou botões (a roda sozinha rola a página). A cor escolhida vai para a URL (`&cor=`). Numeração por público (`sizesOf`): feminino 33–40, masculino 38–46, unissex 34–45, infantil 24–35; 2 tamanhos esgotados fixos por produto (`soldOut`). Avaliações fictícias rotuladas como exemplo. O Ápice 01 também abre nessa página (com link para `/apice/`), mas os cards dele continuam levando a `/apice/`.
- 2026-12-19 — **Sacola e checkout simulado:** frete grátis a partir de R$ 499 (senão R$ 29,90); Pix com 5% de desconto. O formulário só valida no navegador (erro ao sair do campo, some ao corrigir), não pede cartão nem conta, não grava nada e é limpo ao fechar o pedido. Botão "Preencher com dados de exemplo". O pedido fictício esvazia a sacola.

- 2026-12-19 — **Ápice 01 (`/apice/`):** um único palco 3D fixo atrás da página; cada capítulo tem pontos-chave (órbita da câmera, deslocamento do tênis na tela via `setViewOffset`, explodida, raio-X, pisada, noite, corrida, feixe, opacidade) e a rolagem interpola entre eles (`keyframes()` em `pages/apice.ts`; no celular, valores próprios). Texto em seções com `position: sticky`, sem pin do GSAP. Com movimento reduzido, a cena troca por capítulo sem animar e a abertura é pulada.
- 2026-12-19 — **Vista explodida com o GLB:** o próprio modelo em 3 cópias, cada uma desenhando só a sua faixa de altura em relação à linha da sola (`band` em `GlbShoe`: solado < 0,45 × sola, entressola até a sola, cabedal acima), mais placa de carbono e palmilha geradas em código a partir do contorno medido na malha. Fora da explodida e do raio-X, só a cópia inteira é desenhada. O `shoe.ts` procedural continua sem uso.
- 2026-12-19 — **Shader do GlbShoe ganhou:** `uBand` (corte por altura), raio-X por fresnel (`xray`, precisa de `{ xray: true }`) e pisada (`uSquash`/`uStrike`: a entressola afunda do calcanhar à biqueira).
- 2026-12-19 — **Configurador:** cores oficiais (inclusive as limitadas) ou cada parte (cabedal, entressola, detalhe = logo e cadarço) com as cores livres `CONFIG_COLORS` (sem as da campanha, que ficam só nas edições limitadas). A combinação é o id `custom-<cabedal>-<entressola>-<detalhe>` (hex), salvo em `vertice-apice-config` e aceito por `colorwayOf` no Ápice 01. Ao comprar, uma foto do 3D vira a miniatura (`saveCustomThumb`, guarda as 6 últimas no navegador).
- 2026-12-19 — Comparativo do capítulo 8 usa uma "média do mercado" fictícia, com aviso na página.
- 2026-12-19 — Corrigida a cortina de transição entre páginas: o GSAP somava o translate do CSS ao `xPercent` e a cortina parava na frente da página nova. Agora o GSAP controla todo o transform (`main.ts`).

- 2026-12-19 — **Marca (`/marca/`):** hero com chapa de metal perfurado em CSS (máscara de furos em fileiras alternadas) e só a luz que segue o mouse atrás (no toque, passeia sozinha); o `grainGradient` em forma de blob foi removido a pedido. Manifesto palavra a palavra; símbolo "O Arranque" em cena presa (`position: sticky`, 320vh): o contorno se desenha, preenche, as hastes se separam com as guias de 15° e 34°; linha do tempo 2019–2026 (fictícia); loja conceito com a foto em meio-tom hexagonal (`halftone()` novo em `shaders/paper.ts`) que vira a foto na rolagem; campanha com cortes inclinados; fechamento com dithering. `stub.ts` apagado.
- 2026-12-19 — **Home, hero:** o arrastar para girar virou **pegar e soltar com física** (pedido do usuário): segurar faz o tênis seguir o cursor com atraso (lerp 0,1 por quadro), ao soltar cai com gravidade até a sombra, quica uma vez (×−0,4) e volta a flutuar; balança com a velocidade; a sombra acompanha. No toque, só pega se o dedo cair no tênis. Cursor diz "Segure".
- 2026-12-19 — **Home, palavra ÁPICE:** `components/wordfx.ts`. Efeito **localizado na região do mouse** (pedido do usuário, depois de testar a versão na palavra toda): por onde o mouse passa sobre a palavra ficam marcas circulares (raio 150 px, uma a cada 35% do raio); dentro delas as letras ondulam e ficam pontilhadas 4×4 em Giz/Brasa (canvas WebGL que redesenha as letras nas mesmas posições do DOM, em caixa-alta) e o texto do DOM some pela mesma máscara. Cada marca dura 3,2 s: segura o tamanho e depois encolhe; ao sair da palavra, o efeito fica alguns segundos e a palavra volta sólida. Só com mouse e sem movimento reduzido.
- 2026-12-19 — **Foto da campanha = `public/img/campanha-noturna.webp`** (735 × 490, grupo correndo no campo ao amanhecer; o usuário trocou o arquivo). **Na Home: tela cheia, com título, rótulo e botão por cima** (pedido do usuário, mesmo ampliada). Na Marca: inteira, até 735 px. A foto antiga vertical ficou sem uso em `public/img/1campanha-noturna.webp`: **não usar**.
- 2026-12-19 — **Sacola lateral:** botões − / + (1 a 9), `inert` quando fechada, Tab preso dentro, Esc fecha e devolve o foco a quem abriu, a página para de rolar (evento `vt:drawer` → Lenis).
- 2026-12-19 — **Seleção de texto em Lima** (`::selection` em `base.css`), pedido do usuário.
- 2026-12-19 — `.claude/launch.json` na raiz: servidor "vertice-dev" (`npm --prefix site run dev`).
- 2026-12-19 — **Acessibilidade global** (`main.ts` / `layout.ts`): link "Pular para o conteúdo" (o `<main>` ganha `id="conteudo"` e `tabindex=-1` em código); todo `role=radiogroup` do site responde às setas e só a opção marcada entra no Tab (`setupRadioGroups`, observa `aria-checked`); títulos do rodapé viraram `h2`; links mortos do rodapé saíram. Bolinhas de cor dos cards com área de toque de 24 px (`::after`). Visualizador do Produto focável: setas giram/inclinam, + e − aproximam.
- 2026-12-19 — **Movimento reduzido:** `setupReveals()` não anima nada (antes escondia blocos até rolar). No Ápice a cena salta para o ponto-chave mais próximo, sem interpolar; números, rastros de luz, asfalto e céu ficam parados.
- 2026-12-19 — Ápice, capítulo da espuma: o pontilhado fica por cima do palco 3D, então a máscara virou um halo com o centro vazio (`--mx`/`--my`, outro valor no celular).
- 2026-12-19 — Shader do `GlbShoe`: `vtSoleY` com um único `return` (o ANGLE/D3D avisava de variável não inicializada); a curva padrão `SOLE_CURVE` é compartilhada entre vértice e fragmento.
- 2026-12-19 — **Rodada de 16 bugs do usuário:**
  - Logo do tênis sumia de 3/4: o material do tênis é transparente e o Three.js ordenava pelo centro; o decal ganhou `renderOrder = 2` (`glbshoe.ts`).
  - Cortina de transição: ao entrar, sai até `xPercent 240` (o `::after` escuro ficava cobrindo) e é guardada em `-130`; `pageshow` com cache também esconde.
  - Nav e rodapé usam a assinatura oficial `brand/assinatura-horizontal-brasa-giz.svg` como `<img>` (fim do símbolo + logotipo separados, que desproporcionavam).
  - Trilho da Home no desktop: altura 100svh e card dimensionado pela altura da tela (bolinhas visíveis em 1400×730). No celular: rolagem nativa com snap, arrasto com mouse, dica "Arraste para o lado" com barra de progresso.
  - Hero celular: palavra no topo, tênis posicionado entre a palavra e os textos (`placeMobileShoe`), CTAs em 2 colunas.
  - Coleções no celular: só o título, seta redonda de 36 px.
  - Ápice no celular: **auto-enquadramento** (chaves `fit/bt/bb` nos pontos-chave): a câmera recua e centraliza o tênis na faixa livre acima do texto, medida no DOM (`band()`), com `setViewOffset`. Desktop usa `fit:0` (sem mudança).
  - Céu da corrida noturna: `back` azul `#0a1145` no grainGradient (a onda saía da tela e o fundo quase preto parecia sumir).
  - Compra do Ápice no celular: foto do par (miniatura ou snapshot da combinação), tamanho num `<select>` único sincronizado com a grade.
  - Sacola: editor por item (cor e tamanho) com "Substituir este par" (`replaceItem`, junta linhas iguais) ou "Adicionar como novo".
  - Loja no celular: filtros num `<select>`, botões 1/2 colunas (padrão 2, salvo em `vertice-loja-cols`).
  - Marca, símbolo: número do passo fixo por `nth-child` (o contador CSS não conta itens escondidos).
- 2026-12-19 — **Segunda rodada (4 bugs):**
  - Pontilhado da espuma virou camada fixa `.apx-foam` **atrás** do palco 3D (antes ficava por cima, com um buraco que não seguia o tênis no celular); uma linha do tempo só controla a opacidade (0,5) e o redemoinho gira mais devagar (0,2).
  - Sombra do tênis some quando a câmera está rente ao chão (`smoothstep(phi, 0.04, 0.12)`): vista de lado ela virava uma faixa escura.
  - Compra do Ápice no celular: botões lado a lado com 46 px, select de 46 px.
  - Efeito do ÁPICE (`wordfx.ts`) funciona com o dedo: eventos `touchmove` (continuam durante a rolagem), raio 70 px no celular.
  - Flash de HTML na troca de página: plugin `vt-transition-cover` no `vite.config.ts` injeta no `<head>` um script que cobre a tela com brasa se `vt-transition` estiver marcado; o `main.ts` tira a capa quando a cortina está no lugar (rede de segurança de 4 s).
- 2026-12-19 — **Barra de rolagem discreta** (`base.css`): 6 px, sem setas, trilho transparente, alça giz a 15% (brasa no hover); Firefox usa `scrollbar-width: thin`.
- 2026-12-19 — **Tênis sempre sólido:** os GLBs 01 (Ápice) e 10 (Aresta) vêm com material `BLEND` e partes semitransparentes na textura. `patch()` em `glbshoe.ts` força `transparent=false` e o shader fixa `diffuseColor.a = 1` antes do raio-X; só o raio-X (Ápice, capítulo da placa) deixa ver através. O recorte `alphaTest` (MASK) foi mantido. Miniaturas de `apice-01` e `aresta` regeradas.
- 2026-12-19 — **Git:** repositório `mkrosz/vertice-store` (público), branch `main`. Fora do Git (`.gitignore`): `node_modules`, `site/dist`, `assets-src/` (originais de 458 MB), `.playwright-mcp/`.
- 2026-12-19 — **Vercel (a fazer pelo usuário):** importar `mkrosz/vertice-store`; Root Directory `site`, framework Vite, build `npm run build`, saída `dist`. Os 25 GLBs e as 79 miniaturas estão em `site/public` e vão no build (testado com `vite preview`, servidor "vertice-prod" porta 5181).
- 2026-12-19 — **Página 404** (`site/404.html`, `src/pages/notfound.ts`, `src/styles/notfound.css`): "404" gigante com o `wordFx` (ondas + pontilhado no mouse/dedo), um par do catálogo sorteado a cada visita flutuando sem gravidade (arrastar gira com inércia; tocar dá um giro), fundo `grainGradient` ripple + anel de `dithering` sphere, link para o par perdido, "Voltar ao início" e "Ver a loja". Mostra o endereço errado. Vite com `appType: 'mpa'` e plugin `vt-not-found` (dev e preview devolvem a 404 com status 404 para páginas que não existem); na Vercel o `404.html` da raiz do build é usado sozinho.
- 2026-12-19 — Shader do `GlbShoe`: bloco do raio-X só em materiais com luz (`#ifdef STANDARD`); peças `MeshBasicMaterial` (Poça Kids) quebravam a compilação.
- 2026-12-19 — 404: topo só com a logo (`body.is-bare` esconde links, sacola e menu), pedido do usuário. Etiqueta "VANS" do Rampa: usuário pediu para ignorar.
- 2026-12-19 — 404 no celular: "404" a 62vw (quase a largura toda, 60vw em telas baixas) e o tênis centralizado no meio da palavra, na frente do zero, como no desktop.

## 10. Perguntas em aberto
- ~~Git: criar repositório e publicar no GitHub?~~ Feito em 2026-12-19: https://github.com/mkrosz/vertice-store (público desde 2026-12-19).

---

## 11. Como rodar
```
cd site
npm install
npm run dev      # http://127.0.0.1:5180
npm run build    # checa tipos e gera dist/
```
- `site/lab.html` (só em dev, fora do build): bancada do tênis. Parâmetros: `?ry=` giro, `?rx=` inclinação, `?ex=0..1` vista explodida, `?xr=0..1` raio-X. No console: `shoe`, `stage`.

## 12. Mapa do código (o que já existe)
| Arquivo | Papel |
|---|---|
| `src/main.ts` | Lenis + GSAP (ScrollTrigger, SplitText, Flip), cursor, cortina de transição, `setupReveals()` (`[data-reveal]`, `[data-split]`), `initLayout()` |
| `src/components/layout.ts` | Nav, rodapé, sacola lateral (drawer), `SYMBOL` em SVG |
| `src/three/shoe.ts` | **Tênis procedural**: perfis (`halfWidth`, `rocker`, `stack`, `upperH`), camadas, malha técnica gerada por código, vinco de 15° (geometria + shader), colarinho com textura do Poly Haven, cadarços, alça Lima, símbolo no calcanhar. API: `setColorway()`, `explode`, `xray`, `glow`. `COLORWAYS` = 4 cores |
| `src/three/stage.ts` | Palco: renderer transparente, HDRI, luz de recorte Brasa, sombra de contato, `onTick()`, `snapshot()` |
| `src/three/thumbs.ts` | `thumbUrl(produto, cor)` → `/thumbs/<produto>--<cor>.webp` (imagens estáticas) |
| `src/three/glbshoe.ts` | **Tênis GLB** (`GlbShoe(modelId, cor)`): carrega, normaliza, recolore, apaga marcas, decal da logo. API: `ready`, `setColorway()`, `glow` |
| `src/three/models.ts` | Calibragem dos 25 modelos (`MODELS`, `MODEL_IDS`) |
| `src/components/pcard.ts` | Cartão de produto (trilho da Home e grade da Loja), troca de cor por miniatura |
| `src/pages/loja.ts` + `loja/index.html` | Loja: grade dos 25 com filtro por seção (Flip) e créditos 3D (`#creditos`) |
| `miniaturas.html` (só dev) | Regrava as miniaturas em `public/thumbs/` |
| `src/shaders/paper.ts` | `grainGradient` (espera a textura de ruído, devolve `LazyShader`), `dithering`, `meshGradient` |
| `src/data/products.ts` | 25 tênis (`model`, `category`, `gender`, cores), `SECTIONS`, `inSection()`, `CAMPANHA`, `HERO`, `FEATURED`, `brl()` |
| `src/lib/cart.ts` | Sacola em localStorage |
| `src/pages/home.ts` + `styles/home.css` | Home completa |
| `src/data/credits.ts` | Créditos dos 25 modelos do Sketchfab (autor, licença, link) |
| `modelos.html` (só dev) | Bancada de calibragem: `?only=m01&views=side,top,back,iso&cw=azul&dbg=1` (dbg pinta as áreas apagadas de magenta) |
| `public/models/sketchfab/` | GLBs comprimidos (meshopt + WebP) + `CREDITOS.md` |
| `src/pages/produto.ts` + `produto/index.html` + `styles/produto.css` | Produto padrão: visualizador 3D, cor, tamanho, sacola (tênis voa até o ícone), guia de tamanhos, avaliações de exemplo, "complete o visual", crédito do modelo |
| `src/pages/carrinho.ts` + `carrinho/index.html` + `styles/carrinho.css` | Sacola: quantidade, frete, total, checkout simulado e pedido fictício |
| `styles/swatch.css` | Bolinhas de cor (Home e Produto) |
| `src/pages/apice.ts` + `apice/index.html` + `styles/apice.css` | Ápice 01: abertura (símbolo se desenha e se parte), giro, anatomia (explodida com rótulos), espuma (pisada), placa (raio-X), configurador, corrida noturna (HDRI da cidade, asfalto molhado com `Reflector`, rastros de luz), números contra a média, compra com botão magnético. Índice de capítulos à direita |
| `src/pages/marca.ts` + `marca/index.html` + `styles/marca.css` | Marca: chapa perfurada, manifesto, símbolo em cena presa, história, loja conceito em meio-tom, campanha, fechamento |
| `src/components/wordfx.ts` | Ondas + pontilhado no ÁPICE da Home onde o mouse passa |

**Home pronta:** preloader com contador real; hero com fundo de grão do Paper Shaders que muda de cor com o tênis; palavra gigante "ÁPICE" atrás; tênis com arrastar para girar (inércia), paralaxe do mouse, brilho ao passar o mouse e 4 cores com giro de celebração; cena presa na rolagem (o tênis gira para o perfil e recua); faixas em marquee que aceleram com a rolagem; teaser com números que contam e fundo em pontilhado; trilho horizontal de produtos preso na rolagem (miniaturas 3D, troca de cor no card); coleções com 4 shaders diferentes; manifesto revelado palavra a palavra; campanha com paralaxe; loja conceito; newsletter simulada; rodapé. Testado em 1440 px e 375 px.

## 13. Pendências conhecidas
- Silhueta do tênis ainda um pouco "pesada" (lembra plataforma). Refinar na Fase 4: entressola mais esculpida, calcanhar com mais recuo, biqueira mais afilada.
- ~~Bundle em todas as páginas~~: conferido no build, Loja e Sacola já não carregam o three (só main + página).
- ~~Ápice 01: movimento reduzido não testado~~: testado e corrigido. A Home e o card do Ápice ainda não leem a combinação salva no configurador.
- O chunk `glbshoe` (three.js) tem ~700 kB (181 kB gzip); só carrega nas páginas com 3D.

## 14. Progresso (atualizar a cada sessão)

| Data | O que foi feito | Próximo passo |
|---|---|---|
| 2026-12-18 | Identidade visual completa em `brand/` (brandbook, logos SVG, tokens, imagens). | — |
| 2026-12-18 | Plano do site escrito (este arquivo). | Decidir o modelo do tênis e iniciar a Fase 0. |
| 2026-12-18 | Fases 0, 1 e 2: projeto Vite em `site/`, assets do Poly Haven, tênis procedural em camadas, Home completa. Build passa. | **Fase 3:** Loja (filtros + Flip), Produto padrão (visualizador 3D, cor, tamanho, sacola) e página da Sacola. |
| 2026-12-19 | Site no Figma: arquivo criado, tokens/estilos/imagens enviados via MCP; o MCP bateu o limite do Starter, então os componentes e as 6 telas (Home, Loja, Produto, Ápice 01, Marca, Sacola + checkout + drawer) ficaram num plugin local em `figma-plugin/`. | Usuário roda o plugin no Figma Desktop; depois conferir as telas e ajustar. Fase 3 do código segue pendente. |
| 2026-12-19 | **Figma concluído e aprovado** pelo usuário ("fez show"). Fase 3 adiada a pedido. Novo foco: trocar o tênis procedural por modelos realistas do Sketchfab (CC0 / CC BY) e montar o catálogo por seções (feminino, masculino, infantil, corrida, casual). | Curadoria feita: 25 modelos aprovados (20 meus − nº 15 + 6 do usuário) em `brand/sketchfab/CANDIDATOS.md` + `candidatos.jpg`. Usuário aprovou o download (~500 MB brutos; comprimir para a web), depois recolorir e aplicar a logo. Download exige login no Sketchfab. |
| 2026-12-19 | **25 modelos do Sketchfab baixados** (458 MB → 42 MB com meshopt + WebP 2k) em `site/public/models/sketchfab/`; originais em `assets-src/sketchfab/`. Créditos em `src/data/credits.ts` e `CREDITOS.md`. Bancada dev `site/modelos.html` renderiza todos. 4 modelos com material spec-gloss convertidos (`gltf-transform metalrough`). | Normalizar cada modelo (escala, rotação; tirar a base do nº 12 e o disco do nº 15; girar o nº 13), recolorir (máscaras cabedal/sola) + decal da logo Vértice, apagar marcas reais (6, 12, 18, 24), trocar o procedural pelos GLBs no site e montar catálogo por seção. |
| 2026-12-19 | **Tênis reais no site.** 25 GLBs normalizados, recoloridos, com a logo Vértice e as marcas de terceiros apagadas. Home: herói Ápice 01 (modelo nº 1) com as cores limitadas **Azul Campanha** e **Magenta Campanha**, trilho com 8 destaques e 6 seções. Loja `/loja/` com filtro por seção e créditos CC BY. 79 miniaturas estáticas. Build passa; testado em 1440 e 375 px. O `shoe.ts` procedural ficou sem uso (guardado para a vista explodida da Fase 4). | Usuário revisar o visual. Depois: **Fase 3** (página de produto com visualizador 3D do GLB, tamanho e sacola; página da Sacola). Os 42 MB de GLBs vão no build; carregar só o modelo da página aberta. |
| 2026-12-19 | Plugin `figma-plugin-tenis/` gerado: página "Tênis — Catálogo" no Figma com os 25 modelos e as 79 cores como imagem. | Usuário importa e roda o plugin no Figma Desktop e revisa o visual. Depois: **Fase 3**. |
| 2026-12-19 | Pintura cabedal/sola refeita: linha da sola medida por modelo (`mascaras.html` → `soles/*.json`), Calçada sem buracos, logo do Azul Campanha em branco, Rampa Noite com sola branca, cor clara sem pontos coloridos. 79 miniaturas e plugin do Figma regerados. Build passa. | Usuário rodar o plugin `figma-plugin-tenis/` de novo no Figma e revisar. Depois: **Fase 3**. |
| 2026-12-19 | **Fase 3 concluída.** Página de produto com o GLB ao vivo (girar, aproximar, troca de cor, tamanhos, tênis voando até a sacola, guia de tamanhos, avaliações de exemplo, complete o visual, crédito CC BY). Página da sacola com quantidade, frete grátis a partir de R$ 499, checkout simulado com aviso e pedido fictício. Build passa; testado em 1440 e 375 px, console sem erros. | **Fase 4:** Ápice 01 (os 9 capítulos). |
| 2026-12-19 | **Fase 4 concluída.** `/apice/` com os 9 capítulos guiados pela rolagem: abertura com o símbolo, giro, vista explodida em 5 camadas com números, pisada na espuma, raio-X da placa, configurador (salvo e levado à sacola com foto própria), corrida noturna com reflexo, comparativo e compra. Cortina de transição corrigida. Build passa; testado em 1440 e 375 px. | **Fase 5:** página da Marca, microinterações, desempenho (bundle sob demanda), acessibilidade (sacola lateral) e revisão final. |
| 2026-12-19 | **Fase 5 (parte 1).** Página da Marca completa. Home: tênis com pegar e soltar (física), ÁPICE com ondas + pontilhado na região do mouse (some em ~3 s), campanha com a foto nova (`campanha-noturna.webp`) em tela cheia. Sacola lateral com quantidade, foco preso e Esc. Build passa; testado em 1440 e 375 px, console sem erros. | Usuário revisar Marca e Home. Depois: acessibilidade das outras páginas (Loja, Produto, Ápice), testar movimento reduzido, revisão final e decidir o Git. |
| 2026-12-19 | **Fase 5 concluída.** Auditoria de acessibilidade nas 6 páginas: link de pular, setas nos grupos de opção, 3D do Produto pelo teclado, títulos em ordem, alvos de toque, contrastes (índice do Ápice, anos da Marca, estrelas). Movimento reduzido testado no navegador e corrigido (revelações, cena do Ápice, contadores, cena noturna). Pontilhado da espuma não cobre mais o tênis. Aviso de shader eliminado. Build passa; console sem erros em 1440 e 375 px. | Decidir o Git (criar repositório e publicar). Opcional: Home e card do Ápice lerem a combinação do configurador. |
| 2026-12-19 | **16 bugs corrigidos e testados no navegador:** logo do tênis de 3/4, trilho desktop e celular (arrasto), transição entre páginas, editor de cor/tamanho na sacola, hero e coleções no celular, assinatura do rodapé/nav, Ápice no celular (tênis acima dos textos em todos os capítulos, compra com foto e select de tamanho), céu da corrida noturna, loja celular (select + 1/2 colunas, padrão 2), número da Marca. Build passa, console sem erros. | Usuário revisar no celular real. Decidir o Git. |
| 2026-12-19 | Segunda rodada: fundo da espuma sempre visível (atrás do tênis), sombra sem faixa, botões da compra no celular menores, efeito do ÁPICE com o dedo, troca de página sem flash de HTML. Build passa, console sem erros. | Usuário revisar no celular real. Decidir o Git. |
| 2026-12-19 | Barra de rolagem discreta em todo o site. | Usuário revisar no celular real. Decidir o Git. |
| 2026-12-19 | Ápice 01 sem partes transparentes (material forçado sólido; raio-X intacto). Aresta corrigido junto. 8 miniaturas regeradas. Build passa. | Se quiser, regerar o plugin do Figma com as novas miniaturas. Decidir o Git. |
| 2026-12-19 | Projeto no GitHub: https://github.com/mkrosz/vertice-store (privado, branch `main`, 246 arquivos, ~85 MB). | Decidir se torna público; publicar o site (GitHub Pages, Vercel ou Netlify). |
| 2026-12-19 | Repositório público. Build de produção testado: tênis 3D carregam. | Usuário publicar na Vercel (Root Directory `site`). |
| 2026-12-19 | Página 404 com 3D, shaders e volta ao início; testada no dev e no build de produção (desktop e celular). Corrigido erro de shader do Poça Kids. | Publicar na Vercel. |
| 2026-12-19 | 404 com o topo só com a logo (desktop e celular); botões cabem até 320 px. | Publicar na Vercel. |
| 2026-12-19 | 404 no celular com a palavra grande e o tênis na frente do zero (testado em 375 e 320 px). | Publicar na Vercel. |
