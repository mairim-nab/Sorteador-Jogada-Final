# Sorteador Jogada Final

Sorteador para a campanha de iPhones da Sem Parar Empresas. Lê a planilha da campanha, separa os participantes por diretoria e sorteia um ou mais ganhadores, com peso proporcional à quantidade de cupons.

Roda direto no navegador. Não tem servidor nem build: os dados da planilha ficam só na máquina de quem abre a página.

## Como usar

1. Abra o `index.html` no navegador.
2. Anexe a planilha (`.xlsx`) ou use a opção "Colar lista".
3. Escolha a diretoria e a quantidade de sorteados.
4. Clique em "Sortear".

Os resultados ficam na aba "Histórico", que pode ser exportada para Excel.

## Planilha

O sorteador procura as colunas pelo título, em qualquer posição:

| Coluna | Uso |
|---|---|
| `DIRETORIA` | Agrupa os participantes. Diretorias que começam com "SDR" ficam juntas em "SDRs". |
| `REPRESENTANTE` | Nome do participante. |
| `CUPONS` | Quantidade de cupons. |

Se `CUPONS` estiver vazia, o valor é calculado a partir de `META OUT` e `REAL OUT`: abaixo de 100% de atingimento são 0 cupons, acima de 120% são 21, e entre os dois vale `floor(atingimento * 100 - 99)`.

## Regras do sorteio

- Cada cupom vale uma entrada. Quem não tem cupom aparece na lista com 0% de chance e não participa.
- Cada pessoa ganha uma vez só. Quem já foi sorteado sai das próximas rodadas, em qualquer diretoria.
- O sorteio é sem reposição e usa `crypto.getRandomValues`.
- Na opção "Colar lista", cada linha vale um cupom; nome repetido tem mais chances.

## Estrutura

```
index.html   estrutura da página
style.css    visual
script.js    leitura da planilha, sorteio e histórico
```

## Observações

- A leitura de Excel usa a biblioteca [SheetJS](https://sheetjs.com) por CDN, então é preciso estar online ao abrir a página.
- O histórico fica no `localStorage` do navegador. Exporte antes de limpar os dados do navegador ou trocar de computador.
- Não suba planilhas com dados reais para o repositório. O `.gitignore` já ignora arquivos Excel.
