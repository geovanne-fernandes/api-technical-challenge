import { AgendamentosRepository } from "../src/repositories/agendamentos.repository";
import {
  AgendamentosService,
  ConflitoAgendamentoError,
} from "../src/services/agendamentos.service";

describe("AgendamentosService", () => {
  let repository: AgendamentosRepository;
  let service: AgendamentosService;

  beforeEach(() => {
    repository = new AgendamentosRepository();
    service = new AgendamentosService(repository);
  });

  it("permite agendamentos consecutivos no mesmo imóvel", () => {
    service.criar({
      corretorId: "c-101",
      imovelId: "im-1",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });

    expect(() =>
      service.criar({
        corretorId: "c-101",
        imovelId: "im-1",
        inicio: "2026-06-10T15:00:00-03:00",
        duracaoMinutos: 60,
      }),
    ).not.toThrow();
  });

  it("exige deslocamento antes e depois de imóveis diferentes", () => {
    service.criar({
      corretorId: "c-101",
      imovelId: "im-1",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });

    expect(() =>
      service.criar({
        corretorId: "c-101",
        imovelId: "im-2",
        inicio: "2026-06-10T13:00:00-03:00",
        duracaoMinutos: 60,
      }),
    ).toThrow(ConflitoAgendamentoError);

    expect(() =>
      service.criar({
        corretorId: "c-101",
        imovelId: "im-2",
        inicio: "2026-06-10T15:00:00-03:00",
        duracaoMinutos: 60,
      }),
    ).toThrow(ConflitoAgendamentoError);
  });

  it("gera somente sugestões que podem ser agendadas", () => {
    service.criar({
      corretorId: "c-101",
      imovelId: "im-1",
      inicio: "2026-06-10T14:00:00-03:00",
      duracaoMinutos: 60,
    });

    let sugestoes: string[] = [];

    try {
      service.criar({
        corretorId: "c-101",
        imovelId: "im-2",
        inicio: "2026-06-10T14:30:00-03:00",
        duracaoMinutos: 60,
      });
    } catch (error) {
      expect(error).toBeInstanceOf(ConflitoAgendamentoError);
      sugestoes = (error as ConflitoAgendamentoError).resposta.sugestoes;
    }

    expect(sugestoes).toHaveLength(3);

    sugestoes.forEach((inicio, indice) => {
      expect(() =>
        service.criar({
          corretorId: `c-sugestao-${indice}`,
          imovelId: "im-2",
          inicio,
          duracaoMinutos: 60,
        }),
      ).not.toThrow();
    });
  });
});
