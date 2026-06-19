import { z } from "zod";
import { dataLocalValida, isoComOffsetValido } from "../utils/datas";

const idSchema = z
  .string({
    required_error: "Campo obrigatório",
    invalid_type_error: "Deve ser uma string",
  })
  .trim()
  .min(1, "Não pode ser vazio");

export const criarAgendamentoSchema = z
  .object({
    corretorId: idSchema,
    imovelId: idSchema,
    inicio: z
      .string({
        required_error: "Campo obrigatório",
        invalid_type_error: "Deve ser uma string",
      })
      .refine(isoComOffsetValido, "Data/hora deve estar em ISO 8601 com offset"),
    duracaoMinutos: z
      .number({
        required_error: "Campo obrigatório",
        invalid_type_error: "Deve ser um número",
      })
      .int("Deve ser um número inteiro")
      .min(30, "Duração mínima de 30 minutos")
      .max(180, "Duração máxima de 180 minutos")
      .refine((valor) => valor % 30 === 0, {
        message: "Duração deve ser múltipla de 30 minutos",
      }),
  })
  .strict("Campos não reconhecidos no payload");

export const listarAgendamentosSchema = z.object({
  corretorId: idSchema,
  data: z
    .string({
      required_error: "Campo obrigatório",
      invalid_type_error: "Deve ser uma string",
    })
    .refine(dataLocalValida, "Data deve estar no formato YYYY-MM-DD"),
});

export function formatarErrosValidacao(error: z.ZodError) {
  return error.issues.map((issue) => ({
    campo: issue.path.join(".") || "payload",
    mensagem: issue.message,
  }));
}
