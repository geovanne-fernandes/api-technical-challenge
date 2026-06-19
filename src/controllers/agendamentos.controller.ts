import { NextFunction, Request, Response } from "express";
import { agendamentosRepository } from "../repositories/agendamentos.repository";
import {
  AgendamentosService,
  ConflitoAgendamentoError,
  RegraDeNegocioError,
} from "../services/agendamentos.service";
import {
  criarAgendamentoSchema,
  formatarErrosValidacao,
  listarAgendamentosSchema,
} from "../validators/agendamentos.validator";

const service = new AgendamentosService(agendamentosRepository);

export class AgendamentosController {
  criar(req: Request, res: Response, next: NextFunction): void {
    const validacao = criarAgendamentoSchema.safeParse(req.body);

    if (!validacao.success) {
      res.status(400).json({
        status: "erro",
        erros: formatarErrosValidacao(validacao.error),
      });
      return;
    }

    try {
      const agendamento = service.criar(validacao.data);
      res.status(201).json(agendamento);
    } catch (error) {
      if (error instanceof RegraDeNegocioError) {
        res.status(400).json({ status: "erro", mensagem: error.message });
        return;
      }

      if (error instanceof ConflitoAgendamentoError) {
        res.status(409).json(error.resposta);
        return;
      }

      next(error);
    }
  }

  listar(req: Request, res: Response): void {
    const validacao = listarAgendamentosSchema.safeParse(req.query);

    if (!validacao.success) {
      res.status(400).json({
        status: "erro",
        erros: formatarErrosValidacao(validacao.error),
      });
      return;
    }

    res.status(200).json(service.listar(validacao.data));
  }
}
