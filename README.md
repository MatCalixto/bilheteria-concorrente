# Bilheteria concorrente

Projeto final de Paradigmas de Linguagens de Programação.

**Link do vídeo:** https://youtu.be/deregLncHPk

## Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| Matheus Calixto | MatCalixto | Manutenção Repositório, implementação regras.ts (direitoAMeia), preco.ts (aplicarTaxa, montarIngressos, calcularTotal), README.md, 4 de 16 pontos |
| Bruno Cavalcante | Brunocmv1 | Implementação dominio.ts e bilheteria.ts, 14 de 16 pontos |
| Miguel Vieira | miguelzinn | Try Catch em erro de pagamento, tempo limite e liberar poltronas, vídeo explicativo, 16 de 16 pontos |

## Sobre o projeto

Sistema de venda de ingressos que permite reservar uma ou mais poltronas de um evento, calcular o valor dos ingressos e realizar pagamentos de forma concorrente. Estudantes, pessoas com deficiência (PcD) e pessoas com 60 anos ou mais têm direito à meia-entrada. Sobre a soma dos ingressos é aplicada uma taxa de serviço de 10%.

O projeto utiliza TypeScript, Node.js e Express, combinando programação funcional, orientação a objetos e programação concorrente.

## Estrutura do projeto

| Arquivo | Responsabilidade |
| :--- | :--- |
| `src/tipos.ts` | Interfaces e tipos utilizados no projeto. |
| `src/regras.ts` | Regra de direito à meia-entrada. |
| `src/preco.ts` | Cálculo dos valores dos ingressos e do total do pedido (funcional). |
| `src/dominio.ts` | Classe `Evento`, controle das poltronas e hierarquia de erros (orientado a objetos). |
| `src/bilheteria.ts` | Fluxo de venda, reserva de poltronas, pagamento e tratamento de falhas (concorrente). |
| `src/pagamento.ts` | Simulação de uma operadora de pagamento assíncrona. |
| `src/servidor.ts` | Rotas HTTP e tratamento de erros com Express. |
| `src/main.ts` | Configuração dos eventos, da operadora de pagamento e inicialização do servidor. |
| `src/bench.ts` | Benchmark de pedidos simultâneos. |

## Como executar

É necessário ter Node.js 22 ou superior instalado. Consulte o `GUIA.md` para mais detalhes.

```bash
npm install
npm test          # correção automática: mostra os pontos
npm run typecheck # verificação dos tipos
npm start         # serviço em http://localhost:3000
```

Com o servidor em execução, em outro terminal:

```bash
npm run bench     # 200 pedidos simultâneos no evento 1, dois por poltrona
```

Para listar os eventos:

```bash
curl http://localhost:3000/eventos
```

Exemplo de pedido:

```bash
curl -X POST http://localhost:3000/reservas -H 'Content-Type: application/json' \
  -d '{"eventoId":1,"ingressos":[{"nome":"Ana","idade":20,"estudante":true,"pcd":false,"poltrona":7}]}'
```

## Decisões

### 1. Concorrência

**Como vocês garantem que duas pessoas não ficam com a mesma poltrona? Onde estava o `await` perigoso?**

Fizemos isso com o evento.reservar(poltronas), ele verifica se as poltronas estão disponíveis e adiciona ao Set de poltronas ocupadas depois. (método síncrono)

O await perigoso está no await do pagar dentro do try catch, se a reserva fosse feita após esse await, dois pedidos conseguiriam pagar pela mesma poltrona antes dela ser marcada como ocupada, podendo cobrar pagamento duas vezes pela mesma poltrona.

### 2. Orientação a objetos (OO)

**O que o `Evento` esconde e por quê? Por que o `reservar` é tudo ou nada? Por que os erros são uma hierarquia de classes?**

O evento esconde os campos privados marcados com #, id, nome, preço, capacidade e poltronasVendidas, impedindo que outras partes do programa alterem o evento diretamente (apenas pelos métodos reservar e liberar da classe).

O método reservar é tudo ou nada porque precisa verificar se todos os ingressos podem ser reservados, visto que um pedido pode conter ingressos para poltronas livres e outras ocupadas, não se deve poder reservar de forma parcial, caso uma já esteja reservada, nenhuma poltrona do pedido poderá ser reservada.

A hierarquia dos erros permite pegar o comportamento da classe ErroDeNegocio, que estende Error, com a mensagem e status HTTP, cada uma com situações específicas, 400, 404, 409 e 502. Assim, o servidor utiliza o status do erro para montar a resposta http sem precisar tratar cada uma de forma separada.

### 3. Programação funcional

**O que ganhamos com `preco.ts` puro? Como vocês testariam ele sem subir o servidor?**

Ele sendo função pura, o cálculo dos preços não fica atrelado a variáveis globais que mudam. Para as mesmas entradas sempre terá as mesmas saídas, sem alterar os dados originais (arrays, objetos, etc), tornando o código mais reutilizável no futuro.

Podemos testar com testes unitários diretamente em cada uma das funções, por exemplo rodando com:
- valorDoIngresso(100)("meia"), valorDoIngresso(100)("inteira"), aplicarTaxa(0.1)(50), montarIngressos e calcularTotal

### 4. Se fosse em outro paradigma

**Escolham uma das partes e expliquem como ficaria em outro paradigma, e se ficaria melhor ou pior.**

A de preços por exemplo preco.ts, se fosse implementada no paradigma imperativo, percorriríamos a lista de pessoas com um for, criando os ingressos e adicionando a um array com push, para o total do pedido criaríamos uma variável total = 0 que a cada iteração vai somando os valores, sendo aplicado a taxa de serviço no final.

Acreditamos que seria pior, o código seria menos reutilizável, e o uso atual que fizemos do map e reduce facilitam bastante a leitura.

### 5. Concorrente × paralelo

**O Node roda o JavaScript numa linha só: os pedidos de vocês são concorrentes, não paralelos. O que mudaria se a venda rodasse em vários núcleos ao mesmo tempo?**

Se os pedidos fossem executados em paralelo com vários núcleos, com múltiplas threads, pedidos diferentes poderiam reservar a mesma poltrona (pois cada processo teria seu Set de poltronas ocupadas), eles teriam visões diferentes da disponibilidade das poltronas e isso resultaria em duplicidade de poltronas sendo reservadas por pedidos diferentes. 

Para solucionar isso deveria utilizar mecanismos de sincronização entre as threads ou um banco de dados compratilhado com reserva atômica das poltronas.

## Resultados do bench

A configuração padrão utiliza o evento 1, com 100 poltronas, uma operadora com latência de 80 ms e taxa de falha de 10%, e um tempo limite de pagamento de 500 ms.

| Cenário | Pedidos | Tempo (ms) | Vendidos (201) | Poltrona ocupada (409) | Falha de pagamento (502) |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) — medição real | 200 | 325ms | 88 | 100 | 12 |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra vez. 

**O que os números mostram:**

Os números mostram que dos 200 pedidos sendo enviados para o backend, 88 foram confirmados (se tornaram pedidos reais e reservaram poltronas), 100 falharam por conflito (poltronas já estavam reservadas) e outras 12 falharam no momento do pagamento falso (próximo à taxa de 10% aplicada sobre os 100 que chegaram à etapa de pagamento)

Dessa forma os resultados demonstram que o sistema está protegido contra vendas duplicadas que poderiam ocorrer de forma concorrente, além disso as falhas de pagamento não bloqueiam novas tentativas de reserva (as reservas são liberadas) e tudo rodou em 325ms, mostrando o desempenho ao executar várias ao mesmo tempo.