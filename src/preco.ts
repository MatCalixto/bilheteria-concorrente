import type { Pessoa, TipoIngresso, Ingresso } from "./tipos.ts";

export function valorDoIngresso(valor: number,): (tipo: TipoIngresso) => number {
    return (tipo: TipoIngresso) => {
        if (tipo === "meia") 
            return Math.round((valor * 1/2) * 100) / 100; // arredonda para 2 casas decimais
        else if (tipo === "inteira") 
            return valor;
        else 
            throw new Error('Tipo inválido');
    }
} 
export function aplicarTaxa(taxa: number,): (valor: number) => number {
    return (valor: number) => Math.round(valor * (1 + taxa) * 100) / 100;
} 

export function montarIngressos (precoBase: number, pessoas: Pessoa[], temDireitoAMeia: (pessoa: Pessoa) => boolean): Ingresso[] {
    return pessoas.map(pessoa => {
        const tipoIngresso: TipoIngresso = temDireitoAMeia(pessoa) ? "meia" : "inteira";
        return {
            nome: pessoa.nome,
            poltrona: pessoa.poltrona,
            tipo: tipoIngresso,
            valor: valorDoIngresso(precoBase)(tipoIngresso)
        };
    });
}

export function calcularTotal(ingressos: Ingresso[]): number { 
    const subtotal = ingressos.reduce((total, ingresso) => total + ingresso.valor, 0);
    const aplicarServico = aplicarTaxa(0.1); // 10% de taxa de serviço
    const total = aplicarServico(subtotal);
    return total;
}