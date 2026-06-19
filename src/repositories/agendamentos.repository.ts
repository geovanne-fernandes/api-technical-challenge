import { Agendamento } from "../types/agendamento";
import { dataLocal, paraData } from "../utils/datas";

export class AgendamentosRepository {
  private agendamentos: Agendamento[] = [];
  private sequencia = 1;

  proximoId(): string {
    const id = `ag-${String(this.sequencia).padStart(3, "0")}`;
    this.sequencia += 1;
    return id;
  }

  salvar(agendamento: Agendamento): Agendamento {
    this.agendamentos.push(agendamento);
    return agendamento;
  }

  listarPorCorretorEData(corretorId: string, data: string): Agendamento[] {
    return this.agendamentos
      .filter(
        (item) =>
          item.corretorId === corretorId &&
          dataLocal(paraData(item.inicio)) === data,
      )
      .sort(
        (a, b) => paraData(a.inicio).getTime() - paraData(b.inicio).getTime(),
      );
  }

  limpar(): void {
    this.agendamentos = [];
    this.sequencia = 1;
  }
}

export const agendamentosRepository = new AgendamentosRepository();
