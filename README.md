<div align="center">

<img src="site-rsap-novo/assets/img/logo-3d.webp" alt="Logo RSAP Assessoria e Consultoria" width="220">

# RSAP Assessoria e Consultoria

**Site institucional de uma assessoria em folha de pagamento e departamento pessoal, em São Paulo, desde 1989.**

[![Site no ar](https://img.shields.io/badge/site-no%20ar-0C2340?style=for-the-badge)](https://rsap-liart.vercel.app)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/gerador-Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

🔗 **[rsap-liart.vercel.app](https://rsap-liart.vercel.app)**

</div>

---

## 📌 Sobre o projeto

A RSAP cuida do departamento pessoal de **95 empresas** de vários segmentos. O site começou como uma página única e virou um **site de 6 páginas**, para que cada assunto tenha o seu lugar e nada fique amontoado:

| Página | Endereço | Para quê |
|---|---|---|
| Início | `/` | Apresenta a RSAP e leva às três partes principais |
| Serviços | `/servicos` | Os 10 serviços em 3 grupos, como começar e perguntas frequentes |
| Calculadora | `/calculadora-rescisao` | Estimativa de rescisão, explicação de cada verba e dúvidas |
| Notícias | `/noticias` | Mudanças na lei trabalhista, com resumo e link para a fonte |
| Sobre | `/sobre` | História, anos de atuação e valores |
| Contato | `/contato` | Canais de atendimento e formulário que abre o WhatsApp |

O contato é só por WhatsApp, telefone e e-mail, sem área do cliente.

---

## 🧱 Como o site é feito

O site é **HTML, CSS e JavaScript puros**, sem framework. Um gerador simples em Node.js (`tools/build.mjs`) lê o conteúdo de arquivos JSON e escreve as páginas HTML prontas.

**Por que um gerador?**
- **Conteúdo num lugar só:** telefone, serviços, notícias e perguntas ficam em `content/`, e não espalhados por 6 páginas.
- **Google e IAs leem tudo:** as páginas já saem com o texto completo no HTML, sem depender de JavaScript para aparecer.
- **Cabeçalho e rodapé sempre iguais** em todas as páginas.

```
rsap/
├── content/
│   ├── site.json          ← dados da empresa, serviços, passos, valores e perguntas
│   └── noticias.json      ← notícias trabalhistas (a mais nova no topo)
├── tools/
│   └── build.mjs          ← gerador das páginas
├── site-rsap-novo/        ← pasta publicada pela Vercel (Root Directory)
│   ├── index.html, servicos.html, calculadora-rescisao.html,
│   │   noticias.html, sobre.html, contato.html, 404.html   ← geradas
│   ├── sitemap.xml, robots.txt, llms.txt                    ← gerados
│   ├── vercel.json        ← URLs limpas e cache
│   ├── favicon.png
│   └── assets/
│       ├── css/site.css           ← estilos de todas as páginas
│       ├── js/site.js             ← menu, filtro de notícias, formulário
│       ├── js/calculadora.js      ← lógica da calculadora
│       └── img/                   ← logo 3D, logo pequeno, imagem de compartilhamento
├── README.md
└── LICENSE
```

> ⚠️ **Não edite os `.html` de `site-rsap-novo/` à mão.** Eles são reescritos pelo gerador. Mude o conteúdo em `content/` (ou o layout em `tools/build.mjs`) e gere de novo.

---

## ✏️ Como atualizar

Precisa do [Node.js](https://nodejs.org) 18 ou mais novo.

### Adicionar uma notícia
1. Abra `content/noticias.json` e coloque um item novo (a ordem não importa, o gerador ordena pela data):
   ```json
   {
     "data": "2027-01-20",
     "tema": "eSocial",
     "titulo": "Manchete da notícia",
     "resumo": "Uma ou duas frases com as suas palavras, sem copiar o texto da matéria.",
     "fonte": "Nome do site da fonte",
     "url": "https://link-da-noticia"
   }
   ```
2. Rode `node tools/build.mjs`.
3. Faça o commit e o push. A Vercel publica sozinha em uns 30 segundos.

A notícia mais nova vira o destaque. Os filtros por tema aparecem sozinhos quando pelo menos 2 temas tiverem 2 ou mais notícias. Por isso, vale repetir os nomes de tema (por exemplo, sempre "eSocial", e não "e-Social" numa e "eSocial" noutra).

### Notícias automáticas (robô)
De segunda a sexta, às 07:17 (horário de Brasília), o GitHub Actions roda `.github/workflows/noticias.yml`:
1. `tools/fetch-news.mjs` lê os feeds de `content/fontes-noticias.json` (Agência Brasil e Google Notícias).
2. Dá pontos para cada notícia (termo forte vale 2, fraco vale 1) e só guarda as que somam 2 ou mais e não têm termo bloqueado. Descarta as que repetem o assunto de outra dos últimos 10 dias (fica a primeira). A cada rodada, também limpa as automáticas que já estão no arquivo com essas mesmas regras. A manchete sozinha precisa somar pelo menos 1 ponto; o texto do feed só complementa.
3. Entram no máximo 3 por dia, só com manchete, fonte, data e link (`"resumo": ""`, `"auto": true`).
4. Se entrou alguma, gera as páginas, faz o commit e a Vercel publica sozinha.

Para rodar na mão: aba **Actions > Atualizar notícias > Run workflow**. Para testar no computador sem gravar: `node tools/fetch-news.mjs --dry`.

O robô nunca apaga nem mexe nas notícias com resumo escrito à mão, nem nas marcadas com `"fixo": true` (que ficam sempre no topo) ou `"manual": true`. Para preencher o resumo de uma notícia automática, escreva o texto no campo `resumo` e troque `"auto": true` por `"manual": true`.

### Fotos
As fotos ficam em `site-rsap-novo/assets/img/fotos/`: `<arquivo>.webp` (grande) e `<arquivo>-800.webp` (celular). A lista, com texto alternativo, fonte e licença, fica em `content/site.json`, no bloco `fotos`, e os créditos em `site-rsap-novo/assets/img/fotos/CREDITOS.md`. Se uma foto faltar, o site mostra a arte azul no lugar, sem quebrar.

Para trocar por imagens do Gemini, crie a pasta `fotos-gemini/` na raiz com os arquivos `1-sobre`, `2-contato`, `3-hero`, `4-servicos`, `5-beleza`, `6-restaurante`, `7-oficina`, `8-industria` e `9-comercio` (qualquer formato de imagem) e peça ao Claude do VS Code para converter. Essa pasta não vai para o GitHub.

### Mudar telefone, e-mail, horário ou serviços
Edite `content/site.json` e rode `node tools/build.mjs`.

### Quando o domínio próprio estiver pronto
Troque `siteUrl` em `content/site.json` para `https://rsapassessoria.com.br` e gere de novo. Os links canônicos, o sitemap, o `robots.txt` e o `llms.txt` são atualizados juntos.

### Ver o site no computador antes de publicar
`node tools/build.mjs --preview` gera uma versão com links `.html` para abrir direto no navegador. **Depois, rode `node tools/build.mjs` (sem `--preview`) antes do commit.**

---

## 🧮 Calculadora de rescisão

Estimativa **bruta** (sem INSS e IR), seguindo as regras gerais da CLT:

| Verba | Regra |
|---|---|
| Saldo de salário | (salário ÷ 30) × dias trabalhados no mês da saída |
| Aviso prévio | 30 dias + 3 por ano completo, até 90. Metade no acordo. Desconto de 30 dias no pedido de demissão sem cumprir o aviso. |
| 13º proporcional | 1/12 por mês com 15 dias ou mais, contando o aviso indenizado. Em dezembro, pergunta se o 13º do ano já foi pago. |
| Férias proporcionais + 1/3 | 1/12 por mês desde o último aniversário de admissão |
| Férias vencidas + 1/3 | Opcional |
| Multa do FGTS | 40% (sem justa causa) ou 20% (acordo), mostrada à parte |

Tem também a opção "funcionário sem registro", que mostra um alerta sobre regularizar o vínculo. A calculadora não substitui o cálculo oficial.

---

## 🔍 SEO, IA e acessibilidade

- Título, descrição e link canônico próprios em cada página.
- Dados estruturados (Schema.org): `AccountingService`, `BreadcrumbList`, `FAQPage`, `WebApplication` e `ItemList`.
- `robots.txt` liberando buscadores e assistentes de IA, `sitemap.xml` com as 6 páginas e `llms.txt` com os fatos da empresa.
- Testado com axe (WCAG 2.2 AA): link para pular ao conteúdo, foco visível, rótulos em todos os campos, alvos de toque de 44px ou mais e animações desligadas para quem pede menos movimento.
- Transição suave entre páginas nos navegadores compatíveis (View Transitions), sem afetar os outros.

---

## 🚀 Deploy (Vercel)

| Configuração | Valor |
|---|---|
| Framework Preset | Other |
| Root Directory | `site-rsap-novo` |
| Build / Output / Install Command | vazios |
| Branch de produção | `main` |

As páginas são geradas no computador e enviadas prontas, então a Vercel não precisa rodar nenhum build.

---

## 🛣️ Próximos passos

- [ ] Registrar `rsapassessoria.com.br`, ligar na Vercel e trocar o `siteUrl`.
- [ ] Informar o CNPJ em `content/site.json` (campo `cnpj`) para ele aparecer no rodapé e nos dados estruturados.
- [ ] Criar o Google Meu Negócio e cadastrar a empresa em diretórios do setor, como o oHub.
- [ ] Cadastrar o site no Google Search Console e enviar o `sitemap.xml`.
- [ ] Adicionar depoimentos reais de clientes, com autorização.
- [ ] Adicionar uma foto real da equipe ou do escritório na página Sobre.

---

## 👨‍💻 Desenvolvimento

Projeto feito por **André Gonzales Bento**, estudante de Engenharia de Software na FIAP.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://linkedin.com/in/andré-gonzales-bento-035bb3349)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/andregonzalesbento-lgtm)
[![E-mail](https://img.shields.io/badge/E--mail-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:andregonzales.bento@gmail.com)

---

<div align="center">
<sub>© RSAP Assessoria e Consultoria Ltda. Conteúdo e marca pertencem à RSAP. Código sob a licença MIT.</sub>
</div>
