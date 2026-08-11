# Springfield Explorer

Guia interativo do universo de Os Simpsons desenvolvido com HTML, CSS e JavaScript puro. A navegação funciona como uma SPA, sem recarregar a página.

## Recursos

- catálogos paginados de personagens, episódios e locais;
- pesquisa instantânea nos resultados da página atual;
- detalhes em modal acessível;
- favoritos persistidos no `localStorage`;
- cache em memória para evitar requisições repetidas;
- rotas por hash, carregamento skeleton e tratamento de erros;
- layout responsivo e navegação por teclado.

## Executar

```bash
npx serve .
```

## Publicação

O workflow em `.github/workflows/deploy-pages.yml` publica automaticamente a branch `main` no GitHub Pages.

## Dados e atribuição

Dados e imagens fornecidos pela [The Simpsons API](https://thesimpsonsapi.com/). A fonte declara utilizar conteúdo da The Simpsons Wiki sob CC BY-SA. Este é um projeto independente, sem vínculo com os detentores da marca.
