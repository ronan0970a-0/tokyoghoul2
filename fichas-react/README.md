# Fichas — React + Vite + Supabase

Mesma ficha de antes, agora em React. Usa a **mesma tabela e o mesmo formato de dados**, então as fichas já criadas continuam funcionando.

## Estrutura
- `src/App.jsx` — login, tema, personagens e salvamento automático
- `src/Screens.jsx` — telas de login e lista de personagens
- `src/Sheet.jsx` — a ficha (abas, status, listas com foto, NPCs fixados)
- `src/GhoulCard.jsx` — cartão de apresentação do Ghoul (imagem em `src/assets/ghoul-card.jpg`; usa nome, nome em japonês, nascimento, tipo de Kagune e foto 1)
- `src/data.js` — campos, abas e regras por categoria (edite aqui para mudar campos)
- `src/styles.css` — temas Ghoul / CCG / Humano

## Rodar local
1. `npm install`
2. Copie `.env.example` para `.env` e preencha com a URL e a anon key do Supabase.
3. `npm run dev`

## Supabase
Rode `schema.sql` no SQL Editor (se ainda não rodou). Em Authentication > URL Configuration, ponha a URL do Vercel em Site URL.

## Vercel
Suba a pasta no GitHub e importe no Vercel (preset Vite, detectado sozinho).
Em Settings > Environment Variables, crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

## Modo mestre
1. Rode o `schema.sql` (a parte "MESTRE" cria a função `is_master`, os perfis e as políticas).
2. O `schema.sql` já registra `anthonyacbb22@gmail.com` como mestre (a conta precisa já existir; se criar depois, rode o `mestre.sql`). Para outro mestre, troque o e-mail no `mestre.sql`.
3. Ao entrar, o mestre vê "Minhas fichas" e "Todas as fichas (mestre)": busca por personagem/jogador, abrir, editar e excluir qualquer ficha.

## Banco de dados: ordem dos scripts
Rode no SQL Editor do Supabase, nesta ordem (todos podem ser repetidos sem erro):
1. `schema.sql` (tabela, segurança, perfis)
2. `mestre.sql` (acesso do mestre)
3. `melhorias.sql` (novidades abaixo)

## Novidades (melhorias.sql + código)
- **Fotos no Supabase Storage** (bucket `fotos`, público por link): a ficha guarda só o link, então fica leve. Fotos antigas (salvas dentro da ficha) são movidas sozinhas na primeira vez que a ficha é aberta. Se o envio falhar, a foto continua funcionando como antes.
- **Recuperar senha** na tela de login ("Esqueci minha senha"). Em Authentication > URL Configuration, a Site URL do Vercel precisa estar correta, pois o e-mail volta para ela.
- **Aviso de edição simultânea**: o site confere a versão ao salvar e nunca sobrescreve a alteração de outra pessoa sem avisar ("Carregar a versão nova" ou "Manter a minha"). Se ninguém estava editando, a ficha atualiza sozinha em tempo real.
- **Exportar / importar** a ficha (menu lateral) e **Link de leitura** (qualquer pessoa com o link vê a ficha sem editar; dá para desativar).
- **Rolar direto do atributo** (botão d20) e **rolagens visíveis ao mestre** (aba "Rolagens" do mestre).
- **Painel de combate do mestre**: iniciativa, rodadas, turnos e Vida/Sanidade/Fome de vários personagens numa tela.
- **Nível e experiência**, **evolução** de Kagune/Quinque (nível e texto), **Promoções** (aba só para CCG) e **Condições** com selos na Visão geral.
- **Listas**: reordenar (▲▼), buscar, e **Desfazer** ao remover um item.
- **Cartões**: baixar como imagem (PNG) ou Imprimir / PDF.
- **App instalável (PWA)**: em produção o site pode ser instalado no celular (ícone, tela cheia, abre rápido). Os dados continuam vindo da internet; sem conexão a última ficha abre só para leitura.
- **Capa**: `src/assets/capa.jpg` (tela de login) e `public/capa.jpg` + ícones em `public/` (app e prévia de links). Para a prévia aparecer no WhatsApp/Discord, troque em `index.html` o `og:image` por o endereço completo (ex.: `https://seusite.vercel.app/capa.jpg`).
- Botão 🩸 no cabeçalho liga/desliga o sangue. Esc fecha o menu e as janelas. Se algo quebrar, aparece uma tela de erro amigável.

## Testes
`npm install` e depois `npm test` (dados, nomes em japonês e regras de campos por categoria).

## Atenção
- `npm install` agora também instala `html-to-image` (usado para baixar o cartão como imagem).
- As fotos do bucket `fotos` são públicas por link (o endereço é difícil de adivinhar, mas qualquer pessoa que o tenha pode ver a imagem).
