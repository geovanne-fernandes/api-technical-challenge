export const STATUS_CONFIRMADO = "confirmado" as const;

export interface CriarAgendamentoInput {
  corretorId: string;
  imovelId: string;
  inicio: string;
  duracaoMinutos: number;
}

export interface Agendamento {
  agendamentoId: string;
  corretorId: string;
  imovelId: string;
  inicio: string;
  fim: string;
  status: typeof STATUS_CONFIRMADO;
}

export interface FiltroAgendamentos {
  corretorId: string;
  data: string;
}

export interface RespostaConflito {
  status: "conflito";
  motivo: string;
  sugestoes: string[];
}
