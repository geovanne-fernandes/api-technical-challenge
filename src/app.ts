import express, { NextFunction, Request, Response } from "express";
import { agendamentosRouter } from "./routes/agendamentos.routes";

export const app = express();

app.use(express.json());
app.use("/api/agendamentos", agendamentosRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ status: "erro", mensagem: "Rota não encontrada" });
});

app.use(
  (
    error: Error & { status?: number },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (error instanceof SyntaxError && error.status === 400) {
      res.status(400).json({
        status: "erro",
        mensagem: "JSON inválido",
      });
      return;
    }

    console.error(error);
    res.status(500).json({
      status: "erro",
      mensagem: "Erro interno do servidor",
    });
  },
);
