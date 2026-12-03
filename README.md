# Nalu Digital — site institucional

Site estático publicado no GitHub Pages em https://naludigital.com.br (ver `CNAME`).

## Estrutura

```
index.html            página única
assets/nalu.css       estilos; cores em variáveis no :root
assets/nalu.js        animação do topo (ondas que formam o logo)
assets/nalu-marca.svg logo em vetor, também usado como favicon
assets/og.png         imagem de compartilhamento (1200×630)
assets/fontes/        Montserrat e Figtree, servidas pelo próprio site
imagem/               logos originais em PNG
```

## Animação

A fita do logo são duas ondas defasadas. Cada face da fita é amostrada do SVG e
cada ponto tem duas posições: na onda e no logo. A animação interpola entre elas;
rolar a página desfaz o logo de volta em onda. Com "reduzir movimento" ativo no
sistema, o logo aparece pronto e parado.

## Rodar local

```bash
python3 -m http.server 8000
```
