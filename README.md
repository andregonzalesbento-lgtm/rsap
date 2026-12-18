<div align="center">

<img src="site-rsap-novo/logo-480.jpg" alt="Logo RSAP Assessoria e Consultoria" width="140">

# RSAP Assessoria e Consultoria

**Site institucional de uma assessoria em folha de pagamento e departamento pessoal, em São Paulo, atuando desde 1989.**

[![Site no ar](https://img.shields.io/badge/site-no%20ar-0C2340?style=for-the-badge)](https://rsap-liart.vercel.app)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

🔗 **[rsap-liart.vercel.app](https://rsap-liart.vercel.app)**

</div>

---

## 📌 Sobre o projeto

A RSAP cuida da rotina de departamento pessoal de **95 empresas** de vários segmentos: estúdios de beleza, restaurantes, oficinas, indústria, comércio e outros. O site antigo, feito num construtor de sites, saiu do ar por pendência de pagamento e não tinha domínio próprio, conteúdo atualizado nem ferramentas para o cliente.

Este projeto refaz o site do zero com três objetivos:

1. **Passar confiança:** apresentar a empresa, os serviços e os mais de 30 anos de experiência com clareza.
2. **Gerar contatos:** levar o visitante ao WhatsApp, telefone ou e-mail, sem área do cliente, como o dono pediu.
3. **Atrair visitas pelo Google:** notícias trabalhistas atualizadas e uma calculadora de rescisão, que é o que mais se busca no nicho.

O site é **uma página só, em HTML, CSS e JavaScript puros**, sem framework e sem build. Ele abre rápido, é barato de hospedar e fácil de manter.

---

## ✨ Funcionalidades

| Seção | O que faz |
|---|---|
| **Topo** | Emblema da marca em destaque, chamada principal e os números da empresa (desde 1989, 95 empresas, SP e todo o Brasil). |
| **Serviços** | Dez serviços em três grupos (rotina mensal, entradas e saídas, contratos especiais e revisão), cada grupo com uma ilustração em SVG feita para o projeto. |
| **Como funciona** | Os 4 passos para começar com a RSAP. |
| **Calculadora de rescisão** | Estimativa das verbas rescisórias, atualizada enquanto a pessoa digita, com envio do resultado pronto para o WhatsApp. |
| **Notícias trabalhistas** | Manchete, resumo curto, tema, data e link para a fonte. A notícia mais recente aparece em destaque. |
| **Sobre** | História da empresa e um contador de anos de atuação que se atualiza sozinho. |
| **Perguntas frequentes** | Perguntas que abrem e fecham com um clique. |
| **Contato** | WhatsApp, e-mail, horário e área de atendimento, mais um formulário que monta a mensagem e abre o WhatsApp. |

**Outros detalhes:**
- 📱 Layout responsivo, testado em celular (375 px) e desktop, sem rolagem lateral.
- 🧭 O menu destaca a seção que está na tela, e no celular vira um menu que abre e fecha.
- ♿ Foco visível no teclado, textos alternativos nas imagens e animações desligadas para quem pede menos movimento no sistema.
- 🔍 SEO: título e descrição, Open Graph, dados estruturados (Schema.org `AccountingService`), `robots.txt` e `sitemap.xml`.

---

## 🧮 Calculadora de rescisão

A calculadora faz uma **estimativa bruta**, sem descontos de INSS e IR e sem médias de horas extras ou adicionais. Ela segue as regras gerais da CLT:

| Verba | Regra usada |
|---|---|
| Saldo de salário | (salário ÷ 30) × dias trabalhados no mês da saída |
| Aviso prévio | 30 dias + 3 por ano completo, até 90 dias. Metade no acordo. Desconto de 30 dias se o funcionário pedir demissão e não cumprir. |
| 13º proporcional | 1/12 por mês com 15 dias ou mais trabalhados, contando a projeção do aviso indenizado |
| Férias proporcionais + 1/3 | 1/12 por mês desde o último aniversário de admissão |
| Férias vencidas + 1/3 | Opcional, marcada pelo usuário |
| Multa do FGTS | 40% (sem justa causa) ou 20% (acordo), sobre os depósitos estimados. Aparece separada, porque é depositada na conta do FGTS. |

Tipos de desligamento: **sem justa causa, pedido de demissão, acordo entre as partes e justa causa**. Há também a opção **"funcionário sem registro"**, que mostra um alerta sobre regularizar o vínculo antes do acerto.

> ⚠️ A calculadora serve como referência e não substitui o cálculo oficial, que considera convenção coletiva, médias e a documentação do funcionário.

---

## 🗂️ Estrutura

```
rsap/
├── site-rsap-novo/        ← pasta publicada pela Vercel (Root Directory)
│   ├── index.html         ← o site inteiro: HTML, CSS e JavaScript
│   ├── logo-96.jpg        ← logo do cabeçalho e do rodapé
│   ├── logo-480.jpg       ← logo em alta resolução (Open Graph)
│   ├── logo-emblem.webp   ← emblema do topo, com fundo transparente
│   ├── favicon.png
│   ├── robots.txt
│   ├── sitemap.xml
│   └── vercel.json        ← cache das imagens e URLs limpas
├── README.md
└── LICENSE
```

---

## ✏️ Como atualizar o conteúdo

Todo o texto que muda com frequência fica num bloco só, no final do `index.html`:

```js
/* ====== CONTEÚDO EDITÁVEL ====== */
```

### Adicionar uma notícia
Coloque um item novo **no topo** da lista `noticias`. O primeiro item vira o destaque automaticamente.

```js
{
  data: '20 jan 2027',
  tag: 'eSocial',
  titulo: 'Manchete da notícia',
  resumo: 'Uma ou duas frases escritas com as suas palavras, sem copiar o texto da matéria.',
  fonte: 'Nome do site da fonte',
  url: 'https://link-da-noticia'
},
```

Dica: mantenha de 4 a 5 notícias no ar e apague as mais antigas.

### Outras listas
- `servicos`: os grupos e os serviços de cada um.
- `faq`: perguntas e respostas.
- `WA`: o número de WhatsApp usado em todos os botões.

Depois de editar, é só fazer o commit na branch `main`. A Vercel publica sozinha em uns 30 segundos.

---

## 🚀 Deploy

Hospedado na **Vercel**, ligada a este repositório:

| Configuração | Valor |
|---|---|
| Framework Preset | Other |
| Root Directory | `site-rsap-novo` |
| Build / Output / Install Command | vazios |
| Branch de produção | `main` |

Para testar no computador, basta abrir o `index.html` no navegador ou usar a extensão **Live Server** do VS Code.

---

## 🛣️ Próximos passos

- [ ] Registrar o domínio `rsapassessoria.com.br` e ligar na Vercel. Por ser um site comercial, o plano adequado da Vercel é o Pro.
- [ ] Cadastrar o site no Google Search Console e criar o perfil no Google Meu Negócio.
- [ ] Adicionar depoimentos reais de clientes, com autorização.
- [ ] Adicionar o Instagram da RSAP quando o perfil for criado.
- [ ] Adicionar uma foto real do escritório ou da equipe na seção "Sobre".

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
