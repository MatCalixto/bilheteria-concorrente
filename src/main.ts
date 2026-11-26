import { criarBilheteria } from "./bilheteria.js";
import { Evento } from "./dominio.ts";
import { criarPagamentoFalso } from "./pagamento.ts";
import { criarServidor } from "./servidor.js";


const eventos = [
  new Evento( 1, "Gustavo Lima", 250, 100 ),
  new Evento( 2, "Verão Lovina", 200, 400 ),
  new Evento( 3, "Fest Verão", 180, 200 ),
];
const operadora = criarPagamentoFalso({
    latenciaMs: 80,
    taxaDeFalha: 0.1,
});

const bilheteria = criarBilheteria({
  eventos,
  pagar: operadora,
  limitePagamentoMs: 500,
});

const app = criarServidor(bilheteria);
app.listen(3000, () => {
  console.log("Servidor rodando na porta 3000");
});