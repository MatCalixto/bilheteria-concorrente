import type { ConfigBilheteria, Pedido, Comprovante } from "./tipos.ts";
import {
  DadosInvalidosErro,
  NaoEncontradoErro,
  PagamentoErro,
} from "./dominio.ts";
import { direitoAMeia } from "./regras.ts";
import { montarIngressos, calcularTotal } from "./preco.ts";

function comTempoLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(new Error("tempo esgotado")), ms);
  });
  // O finally desliga o relógio quando a cobrança termina antes.
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}
// Classe que controla as vendas de ingressos
export class Bilheteria {
  #eventos: ConfigBilheteria["eventos"]; // Guarda a lista de eventos disponíveis
  #pagar: ConfigBilheteria["pagar"]; // guarda a função responsável por realizar os pagamentos
  #limitePagamentoMs: number; // servirá para guardar o tempo máximo para o pagamento.
  #proximaReservaId: number; // controla o número da próxima reserva

  // Construtor que recebe as configurações necessárias para criar a bilheteria
  constructor(config: ConfigBilheteria) {
    this.#eventos = config.eventos;
    this.#pagar = config.pagar;
    this.#limitePagamentoMs = config.limitePagamentoMs;
    this.#proximaReservaId = 1; // A primeira reserva terá o id 1
  }

  // retorna uma lista de todos os eventos
  listarEventos() {
    return this.#eventos.map((evento) => evento.info());
  }

  async reservar(pedido: Pedido): Promise<Comprovante> {
    // verifica se o pedido existe e se possui pelo menos um ingresso
    if (
      !pedido ||
      !Array.isArray(pedido.ingressos) ||
      pedido.ingressos.length === 0
    ) {
      throw new DadosInvalidosErro(
        "O pedido precisa ter pelo menos um ingresso.",
      );
    }

    // procura o evento que pelo ID
    const evento = this.#eventos.find(
      (evento) => evento.info().id === pedido.eventoId,
    );
    if (!evento) {
      throw new NaoEncontradoErro("Evento não encontrado.");
    }

    // cria uma lista com os números das poltronas pedidos
    const poltronas = pedido.ingressos.map((pessoa) => pessoa.poltrona);
    
    // verifica quem tem direito à meia-entrada
    const ingressos = montarIngressos(
      evento.info().preco,
      pedido.ingressos,
      direitoAMeia,
    );
    const total = calcularTotal(ingressos); // valor total

    // reserva as poltronas antes de iniciar o pagamento
    evento.reservar(poltronas); 

    try {
      // tenta realizar o pagamento
      await comTempoLimite(this.#pagar(total), this.#limitePagamentoMs);
    } catch (error) {
      evento.liberar(poltronas); // libera as poltronas caso o pagamento falhe
      throw new PagamentoErro("Pagamento falhou.");
    }

    // cria o comprovante com os dados da reserva realizada
    const comprovante: Comprovante = {
      reservaId: this.#proximaReservaId,
      eventoId: pedido.eventoId,
      ingressos,
      total,
    };

    // Incrementa o número para a próxima reserva
    this.#proximaReservaId++;

    // Retorna o comprovante
    return comprovante;
  }
}

// Exporta uma função que cria e retorna uma nova bilheteria
export function criarBilheteria(config: ConfigBilheteria): Bilheteria {
  return new Bilheteria(config);
}
