import { AgendamentosRepository } from "../repositories/agendamentos.repository";
import {
  Agendamento,
  CriarAgendamentoInput,
  FiltroAgendamentos,
  RespostaConflito,
  STATUS_CONFIRMADO,
} from "../types/agendamento";
import {
  ABERTURA_MINUTOS,
  DESLOCAMENTO_MINUTOS,
  FECHAMENTO_MINUTOS,
  adicionarMinutos,
  criarDataLocal,
  dataLocal,
  diferencaEmMinutos,
  estaNaJanelaDeAtendimento,
  mesmoTurno,
  paraData,
  paraIsoLocal,
} from "../utils/datas";

export class RegraDeNegocioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RegraDeNegocioError";
  }
}

export class ConflitoAgendamentoError extends Error {
  constructor(public readonly resposta: RespostaConflito) {
    super(resposta.motivo);
    this.name = "ConflitoAgendamentoError";
  }
}

interface Intervalo {
  inicio: Date;
  fim: Date;
  imovelId: string;
}

export class AgendamentosService {
  constructor(private readonly repository: AgendamentosRepository) {}

  criar(input: CriarAgendamentoInput): Agendamento {
    const inicio = paraData(input.inicio);
    const fim = adicionarMinutos(inicio, input.duracaoMinutos);

    if (!estaNaJanelaDeAtendimento(inicio, fim)) {
      throw new RegraDeNegocioError(
        "O agendamento deve começar a partir das 08:00 e terminar até as 19:00 no horário de Brasília",
      );
    }

    const data = dataLocal(inicio);
    const existentes = this.repository.listarPorCorretorEData(
      input.corretorId,
      data,
    );

    if (
      !this.horarioDisponivel(
        inicio,
        fim,
        input.imovelId,
        existentes,
      )
    ) {
      throw new ConflitoAgendamentoError({
        status: "conflito",
        motivo:
          "Corretor indisponível devido ao tempo de deslocamento necessário",
        sugestoes: this.gerarSugestoes(input, existentes),
      });
    }

    return this.repository.salvar({
      agendamentoId: this.repository.proximoId(),
      corretorId: input.corretorId,
      imovelId: input.imovelId,
      inicio: paraIsoLocal(inicio),
      fim: paraIsoLocal(fim),
      status: STATUS_CONFIRMADO,
    });
  }

  listar(filtro: FiltroAgendamentos): Agendamento[] {
    return this.repository.listarPorCorretorEData(
      filtro.corretorId,
      filtro.data,
    );
  }

  private horarioDisponivel(
    inicio: Date,
    fim: Date,
    imovelId: string,
    existentes: Agendamento[],
  ): boolean {
    return existentes.every((agendamento) =>
      this.intervalosCompativeis(
        { inicio, fim, imovelId },
        {
          inicio: paraData(agendamento.inicio),
          fim: paraData(agendamento.fim),
          imovelId: agendamento.imovelId,
        },
      ),
    );
  }

  private intervalosCompativeis(a: Intervalo, b: Intervalo): boolean {
    const deslocamento =
      a.imovelId === b.imovelId ? 0 : DESLOCAMENTO_MINUTOS;

    if (a.fim.getTime() <= b.inicio.getTime()) {
      return diferencaEmMinutos(b.inicio, a.fim) >= deslocamento;
    }

    if (b.fim.getTime() <= a.inicio.getTime()) {
      return diferencaEmMinutos(a.inicio, b.fim) >= deslocamento;
    }

    return false;
  }

  private gerarSugestoes(
    input: CriarAgendamentoInput,
    existentes: Agendamento[],
  ): string[] {
    const solicitado = paraData(input.inicio);
    const data = dataLocal(solicitado);
    const ultimoInicio = FECHAMENTO_MINUTOS - input.duracaoMinutos;
    const candidatos: Date[] = [];

    for (
      let minuto = ABERTURA_MINUTOS;
      minuto <= ultimoInicio;
      minuto += 30
    ) {
      const inicio = criarDataLocal(data, minuto);
      const fim = adicionarMinutos(inicio, input.duracaoMinutos);

      if (
        inicio.getTime() !== solicitado.getTime() &&
        this.horarioDisponivel(inicio, fim, input.imovelId, existentes)
      ) {
        candidatos.push(inicio);
      }
    }

    return candidatos
      .sort((a, b) => {
        const prioridadeTurnoA = mesmoTurno(a, solicitado) ? 0 : 1;
        const prioridadeTurnoB = mesmoTurno(b, solicitado) ? 0 : 1;
        if (prioridadeTurnoA !== prioridadeTurnoB) {
          return prioridadeTurnoA - prioridadeTurnoB;
        }

        const distanciaA = Math.abs(a.getTime() - solicitado.getTime());
        const distanciaB = Math.abs(b.getTime() - solicitado.getTime());
        return distanciaA - distanciaB || a.getTime() - b.getTime();
      })
      .slice(0, 3)
      .map(paraIsoLocal);
  }
}
