import request from "supertest";
import { app } from "../src/app";
import { agendamentosRepository } from "../src/repositories/agendamentos.repository";

const base = {
  corretorId: "c-101",
  imovelId: "im-553",
  inicio: "2026-06-10T14:00:00-03:00",
  duracaoMinutos: 60,
};

describe("Agenda de visitas", () => {
  beforeEach(() => agendamentosRepository.limpar());

  it("cria um agendamento com sucesso", async () => {
    const resposta = await request(app)
      .post("/api/agendamentos")
      .send(base)
      .expect(201);

    expect(resposta.body).toEqual({
      agendamentoId: "ag-001",
      corretorId: "c-101",
      imovelId: "im-553",
      inicio: "2026-06-10T14:00:00-03:00",
      fim: "2026-06-10T15:00:00-03:00",
      status: "confirmado",
    });
  });

  it("lista cronologicamente por corretor e dia", async () => {
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T16:00:00-03:00" });
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T09:00:00-03:00" });
    await request(app)
      .post("/api/agendamentos")
      .send({
        ...base,
        corretorId: "c-999",
        inicio: "2026-06-10T11:00:00-03:00",
      });

    const resposta = await request(app)
      .get("/api/agendamentos")
      .query({ corretorId: "c-101", data: "2026-06-10" })
      .expect(200);

    expect(resposta.body).toHaveLength(2);
    expect(resposta.body.map((item: { inicio: string }) => item.inicio)).toEqual([
      "2026-06-10T09:00:00-03:00",
      "2026-06-10T16:00:00-03:00",
    ]);
  });

  it.each([
    ["payload inválido", { ...base, corretorId: "" }],
    ["duração menor que 30", { ...base, duracaoMinutos: 20 }],
    ["duração maior que 180", { ...base, duracaoMinutos: 210 }],
    ["duração não múltipla de 30", { ...base, duracaoMinutos: 45 }],
  ])("retorna 400 para %s", async (_caso, payload) => {
    await request(app).post("/api/agendamentos").send(payload).expect(400);
  });

  it("retorna 400 antes das 08:00", async () => {
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T07:30:00-03:00" })
      .expect(400);
  });

  it("retorna 400 quando termina após as 19:00", async () => {
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T18:30:00-03:00" })
      .expect(400);
  });

  it("retorna 409 para sobreposição", async () => {
    await request(app).post("/api/agendamentos").send(base).expect(201);
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T14:30:00-03:00" })
      .expect(409);
  });

  it("permite encaixe imediato no mesmo imóvel", async () => {
    await request(app).post("/api/agendamentos").send(base).expect(201);
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T15:00:00-03:00" })
      .expect(201);
  });

  it("bloqueia encaixe imediato em imóvel diferente", async () => {
    await request(app).post("/api/agendamentos").send(base).expect(201);
    await request(app)
      .post("/api/agendamentos")
      .send({
        ...base,
        imovelId: "im-999",
        inicio: "2026-06-10T15:00:00-03:00",
      })
      .expect(409);
  });

  it("aplica deslocamento também em relação a agendamento posterior", async () => {
    await request(app)
      .post("/api/agendamentos")
      .send({ ...base, inicio: "2026-06-10T16:00:00-03:00" })
      .expect(201);

    await request(app)
      .post("/api/agendamentos")
      .send({
        ...base,
        imovelId: "im-999",
        inicio: "2026-06-10T15:00:00-03:00",
      })
      .expect(409);
  });

  it("retorna até 3 sugestões válidas dentro da janela e com deslocamento", async () => {
    await request(app).post("/api/agendamentos").send(base).expect(201);

    const conflito = await request(app)
      .post("/api/agendamentos")
      .send({
        ...base,
        imovelId: "im-999",
        inicio: "2026-06-10T14:30:00-03:00",
      })
      .expect(409);

    expect(conflito.body.sugestoes).toHaveLength(3);

    for (const inicio of conflito.body.sugestoes as string[]) {
      expect(inicio).toMatch(/-03:00$/);
      const hora = Number(inicio.slice(11, 13));
      expect(hora).toBeGreaterThanOrEqual(8);
      expect(hora).toBeLessThan(19);

      await request(app)
        .post("/api/agendamentos")
        .send({
          ...base,
          corretorId: `teste-${inicio}`,
          imovelId: "im-999",
          inicio,
        })
        .expect(201);
    }

    expect(conflito.body.sugestoes).not.toContain(
      "2026-06-10T15:00:00-03:00",
    );
  });

  it("retorna 400 sem query params obrigatórios", async () => {
    await request(app).get("/api/agendamentos").expect(400);
  });

  it("retorna 400 para data impossível na consulta", async () => {
    await request(app)
      .get("/api/agendamentos")
      .query({ corretorId: "c-101", data: "2026-02-30" })
      .expect(400);
  });

  it("aceita agendamento que termina exatamente às 19:00", async () => {
    await request(app)
      .post("/api/agendamentos")
      .send({
        ...base,
        inicio: "2026-06-10T18:30:00-03:00",
        duracaoMinutos: 30,
      })
      .expect(201);
  });

  it("converte entrada com outro offset para o horário de Brasília", async () => {
    const resposta = await request(app)
      .post("/api/agendamentos")
      .send({
        ...base,
        inicio: "2026-06-10T17:00:00Z",
      })
      .expect(201);

    expect(resposta.body.inicio).toBe("2026-06-10T14:00:00-03:00");
    expect(resposta.body.fim).toBe("2026-06-10T15:00:00-03:00");
  });
});
