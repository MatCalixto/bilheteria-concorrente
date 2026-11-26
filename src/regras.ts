import type { Pessoa } from "./tipos.ts";

export function direitoAMeia(Pessoa: Pessoa): boolean {
  // direito a meia entrada
  if (Pessoa.idade >= 60 || Pessoa.estudante || Pessoa.pcd) 
    return true;
  return false;
}