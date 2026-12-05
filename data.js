// =============================================================================
// DADOS DA PAN-A — edite este arquivo para atualizar parceiros e influenciadores
// =============================================================================


// -----------------------------------------------------------------------------
// PARCEIROS
//
// Campos de cada parceiro:
//   name  → Nome da empresa parceira
//   size  → Tamanho da audiência (número inteiro, ex: 350000 para 350 mil)
//   image → Caminho para a imagem/logo — aceita .jpg, .png, .svg, .webp
//            (ex: "img/partners/empresa.png" ou "img/partners/empresa.jpg")
// -----------------------------------------------------------------------------
const partners = [
  {
    name: "Gamology",
    size: 2080000,
    image: "img/partners/gamology.jpg"
  },
  {
    name: "La Roche Posay",
    size: 1400000,
    image: "img/partners/laroche.jpg"
  },
  {
    name: "Pokemon Go",
    size: 2600000,
    image: "img/partners/pokemongo.jpg"
  },
  {
    name: "Pokemon Company",
    size: 7300000,
    image: "img/partners/pokemon_company.jpg"
  },
  {
    name: "Akiba Station",
    size: 42400,
    image: "img/partners/akiba.jpg"
  },
  {
    name: "Universidade Cruzeiro do Sul",
    size: 76700,
    image: "img/partners/cruzeiro.jpg"
  },
  {
    name: "Lumo Entertainment",
    size: 4000,
    image: "img/partners/lumo.jpg"
  },
  {
    name: "Anime Hunter",
    size: 22500,
    image: "img/partners/anime_hunter.jpg"
  },
  {
    name: "Ragnarok Online Latam",
    size: 51900,
    image: "img/partners/ragnarok_latam.jpg"
  },
  {
    name: "NVidia",
    size: 3400000,
    image: "img/partners/nvidia.jpg"
  },
  {
    name: "Mercado Livre",
    size: 12000000,
    image: "img/partners/mercado_livre.jpg"
  }
];


// -----------------------------------------------------------------------------
// INFLUENCIADORES  (cada um deles vira uma página de Media Kit)
//
// REGRA DE OURO: tudo que ficar vazio ("", [] ou {}) simplesmente NÃO aparece na
// página. Preencha só o que você tiver — o resto some sozinho.
//
// ── Dados gerais ─────────────────────────────────────────────────────────────
//   name          → Nome do influenciador
//   slug          → Identificador único da URL (minúsculas, sem espaços, hífens
//                   no lugar de espaços — ex: "ana-flicker")
//   image         → Foto pequena/quadrada (ícone redondo). Ex: "img/influencers/nome.jpg"
//   fullImage     → Foto grande, usada como fundo do topo da página.
//                   Use uma imagem de pelo menos ~1600px de largura; se for
//                   pequena demais, a página usa só um fundo desfocado.
//   imagePosition → (opcional) Qual parte da foto grande ficar visível quando ela
//                   é cortada. "X% Y%": "50% 0%" = topo, "50% 50%" = centro,
//                   "50% 100%" = parte de baixo. Vazio = "50% 25%".
//   location      → Cidade/região. Ex: "São Paulo, Brasil"
//   topics        → Assuntos principais. Ex: ["Games", "Humor", "Tecnologia"]
//   bio           → Texto curto de apresentação (1-3 frases)
//   mediaKitUrl   → (opcional) Link do Midia Kit em PDF (Google Drive etc.).
//                   Vira o botão "Baixar Media Kit". Vazio = sem botão.
//   videos        → (opcional) Lista de links de vídeos que aparecem incorporados no
//                   final da página. Aceita TikTok, Instagram e YouTube, vídeos
//                   curtos (Shorts, Reels, TikTok) ou longos. Cole o link completo
//                   do vídeo, como aparece no navegador. Ex:
//                     videos: [
//                       "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
//                       "https://www.youtube.com/shorts/aqz-KE-bpKQ",
//                       "https://www.tiktok.com/@usuario/video/7234567890123456789",
//                       "https://www.instagram.com/reel/Cxxxxxxxxxx/",
//                     ],
//                   Lista vazia (ou só com itens vazios) = a seção não aparece.
//                   Links encurtados (vm.tiktok.com, instagr.am) não funcionam:
//                   abra o link no navegador e copie o endereço completo.
//                   Link que não for entendido é ignorado (veja o console do navegador).
//
// ── Redes sociais (dentro de "networks") ─────────────────────────────────────
//   Redes disponíveis: instagram, tiktok, youtube, twitch
//   Rede que a pessoa não tem → use null (ou apague a linha).
//
//   url         → Link do perfil
//   handle      → (opcional) @usuário. Vazio = é deduzido do link
//   followers   → Seguidores (inscritos no YouTube)
//   totalLikes  → Total de curtidas
//   totalViews  → Total de visualizações
//   avgViews    → Média de visualizações por post/vídeo
//   gender      → Distribuição por gênero, em %: { male: 54.2, female: 45.8 }
//   age         → Faixas etárias, em % do público, separadas por gênero:
//                   male:   { "18-24": 16.1, "25-34": 23.7, "35-44": 7.7 }
//                   female: { "18-24": 17.9, "25-34": 22.4, "35-44": 4.6 }
//                 (use só as faixas que tiver; as vazias são ignoradas)
//   countries   → Países ou regiões do público, em %. Ex:
//                   { "Brasil": 82, "Portugal": 6, "Estados Unidos": 3 }
//                 (se a soma não chegar a 100, o resto aparece como "Outros")
//
// ── Como escrever os números ─────────────────────────────────────────────────
//   Números grandes: aceita 91000, 91_000, "91K", "91 mil", "1,3M" ou "2.5M".
//   Porcentagens:    aceita 23.7, 23,7, "23,7%" ou "23.7%".
//   Todos são convertidos e arredondados na tela (ex: 1250000 → "1,3M").
//   O total de seguidores no topo da página é a soma dos "followers" das redes.
//
// ── Modelo para copiar e colar numa nova rede ────────────────────────────────
//   instagram: {
//     url: "", handle: "",
//     followers: "", totalLikes: "", totalViews: "", avgViews: "",
//     gender: { male: "", female: "" },
//     age: {
//       male:   { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
//       female: { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
//     },
//     countries: {},
//   },
// -----------------------------------------------------------------------------
const influencers = [
  {
    name: "Ana Flicker",
    slug: "ana-flicker",
    image: "img/influencers/ana_flicker.jpg",
    fullImage: "img/influencers/ana_flicker_big.png",
    imagePosition: "50% 30%",
    location: "Brasil",
    topics: ["Games", "Geek", "Pokémon"],
    bio: "Com foco em games e assuntos geek, ela alcança centenas de milhares de seguidores através de seu bom humor e carisma enquanto fala de jogos, com grande foco em Pokémon e suas vertentes.",
    mediaKitUrl: "",
    //mediaKitUrl: "https://drive.google.com/file/d/19_4m9rLEZWg5hRAgDTfLPG2rrGQ8t6yh/view",
    videos: [
      "https://www.instagram.com/ana.flicker/reel/DbRYQu7g8An/",
      "https://www.tiktok.com/@ana.flicker/video/7640221050575408391",
      "https://www.youtube.com/watch?v=gMkPpteRToM",
    ],
    networks: {
      instagram: {
        url: "https://www.instagram.com/ana.flicker/", handle: "",
        followers: "131.8K", totalLikes: "", totalViews: "", avgViews: "28K",
        gender: { male: 82.6, female: 17.4 },
        age: {
          male:   { "13-17": "", "18-24": 29.1, "25-34": 41.1, "35-44": 10, "45-54": 1.8, "55-64": 0.3, "65+": 0.3 },
          female: { "13-17": "", "18-24": 7.1,  "25-34": 7,    "35-44": 2.1, "45-54": 0.9, "55-64": 0.2, "65+": 0.1 },
        },
        countries: { "Brasil": 97, "Portugal": 1.4, "Estados Unidos": 0.3, "Japão": 0.2 },
      },
      tiktok: {
        url: "https://www.tiktok.com/@ana.flicker", handle: "",
        followers: "232.6K", totalLikes: "8.6M", totalViews: "45.4M", avgViews: "17K",
        gender: { male: 65, female: 34 },
        age: {
          male:   { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
          female: { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
        },
        countries: { "Brasil": 98.6, "Portugal": 1.0 },
      },
      youtube: {
        url: "https://www.youtube.com/@ana.flicker", handle: "",
        followers: "104K", totalLikes: "", totalViews: "25.4M", avgViews: "27.5K",
        gender: { male: 74.5, female: 24.8 },
        age: {
          male:   { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
          female: { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
        },
        countries: { "Brasil": 94.4, "Portugal": 1.8, "Estados Unidos": 0.2, "Japão": 0.1, "Angola": 0.1 },
      },
      twitch: null
    }
  },
  {
    name: "Malu Lutfi",
    slug: "malu-lutfi",
    image: "img/influencers/malu_lutfi.jpg",
    fullImage: "img/influencers/malu_lutfi.jpg",   // TODO: trocar por uma foto grande (ver "fullImage" acima)
    imagePosition: "",
    location: "",
    topics: ["Humor", "Opinião", "Cotidiano"],
    bio: "Seu humor ácido e convicto de opiniões fortes torna a Malu a pessoa perfeita para engajar com assuntos cotidiados e inusitados igualmente!",
    mediaKitUrl: "https://drive.google.com/file/d/1s9FwCXfVzsJVLg_qilV5TVAf9scF9j9D/view",
    videos: [],
    networks: {
      instagram: {
        url: "https://www.instagram.com/malulutfi/", handle: "",
        followers: "1.3K", totalLikes: "", totalViews: "", avgViews: "",
        gender: { male: "", female: "" },
        age: {
          male:   { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
          female: { "13-17": "", "18-24": "", "25-34": "", "35-44": "", "45-54": "", "55-64": "", "65+": "" },
        },
        countries: {},
      },
      youtube: null,
      tiktok:  null,
      twitch:  null
    }
  }
];
