export abstract class ErroDeNegocio extends Error {
  
    public readonly status: number; // Criado para guardar o código HTTP

    constructor(mensagem: string, status: number) {
        super(mensagem); // Define a mensagem do erro.
        this.name = this.constructor.name;
        this.status = status; // Armazena o status HTTP.
    }
}
// Erro para dados inválidos
export class DadosInvalidosErro extends ErroDeNegocio {
    constructor(mensagem: string) {
        super(mensagem, 400); //Retorna HTTP 400.
    }
}
// Erro quando um evento não é encontrado
export class NaoEncontradoErro extends ErroDeNegocio {
    constructor(mensagem: string) {
        super(mensagem, 404);
    }
}
// Erro quando uma poltrona já está ocupada
export class PoltronaOcupadaErro extends ErroDeNegocio {
    constructor(mensagem: string) {
        super(mensagem, 409);
    }
}
// Erro quando ocorre uma falha no pagamento
export class PagamentoErro extends ErroDeNegocio {
    constructor(mensagem: string) {
        super(mensagem, 502);
    }
}
// representa um evento e controla suas poltronas
export class Evento {
    #id: number;
    #nome: string;
    #preco: number;
    #capacidade: number;
    #poltronasVendidas: Set<number>;

    // Construtor que recebe os dados do evento quando ele é criado
    constructor(
        id: number,
        nome: string,
        preco: number,
        capacidade: number
    ) {
        this.#id = id;
        this.#nome = nome;
        this.#preco = preco;
        this.#capacidade = capacidade;
        this.#poltronasVendidas = new Set<number>(); // Cria um conjunto vazio para armazenar as poltronas vendidas com Set que não permite valores repetidos.
    }

    //retorna a quantidade de poltronas ainda disponíveis.
    get disponivel(): number {
        return this.#capacidade - this.#poltronasVendidas.size;
    }

    // Recebe uma lista de poltronas e tenta reservar todas.
    reservar(poltronas: number[]): void {
        // Verifica se a lista existe e possui pelo menos uma poltrona.
        if (!Array.isArray(poltronas) || poltronas.length === 0) {
            throw new DadosInvalidosErro("Informe ao menos uma poltrona.");
        }

        // identifica poltronas repetidas.
        const poltronasUnicas = new Set(poltronas);

        // se o tamanho diminuir, significa que havia números repetidos.
        if (poltronasUnicas.size !== poltronas.length) {
            throw new DadosInvalidosErro("Existem poltronas repetidas no pedido.");
        }

        // Verifica se todos os números de poltrona são inteiros e estão dentro da capacidade do evento.
        if (poltronas.some((poltrona) => !Number.isInteger(poltrona) || poltrona < 1 || poltrona > this.#capacidade)) {
            throw new DadosInvalidosErro("Número de poltrona inválido.");
        }

        // Verifica se alguma das poltronas solicitadas já foi vendida.
        if (poltronas.some((poltrona) => this.#poltronasVendidas.has(poltrona))) {
            throw new PoltronaOcupadaErro("Uma ou mais poltronas já estão ocupadas.");
        }

        // só depois de todas as validações, adiciona as poltronas ao conjunto
        // para garantir que todas ou nenhuma sejam reservadas
        poltronas.forEach((poltrona) => {this.#poltronasVendidas.add(poltrona);});
    }

  // recebe a lista e libera as poltronas que estavam reservadas.
    liberar(poltronas: number[]): void {
        // verifica se a lista existe e não está vazia.
        if (!Array.isArray(poltronas) || poltronas.length === 0) {
            throw new DadosInvalidosErro("Informe ao menos uma poltrona.");
        }

        // confere se todas as poltronas informadas estão reservadas.
        if (poltronas.some((poltrona) => !this.#poltronasVendidas.has(poltrona))) {
            throw new DadosInvalidosErro(
                "Não é possível liberar uma poltrona que não está reservada."
            );
        }
        // Remove as poltronas do conjunto de vendidas.
        poltronas.forEach((poltrona) => {this.#poltronasVendidas.delete(poltrona);});
    }

  // retorna as informações públicas do evento em um objeto.
    info() {
        return {
            id: this.#id,
            nome: this.#nome,
            preco: this.#preco,
            capacidade: this.#capacidade,
            disponivel: this.disponivel,
        };
    }
}
