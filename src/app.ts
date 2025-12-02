import "dotenv/config";
import express, { type Application, type NextFunction, type Request, type Response } from 'express';
import RouterApp from "./routes.js";
import { patchAsync } from "./middlewares/patchAsync.js";
import cors from 'cors';

export default class App {
  private port!: number;
  private server: Application;

  constructor() {
    this.portProp = String(process.env.PORT);
    this.server = express();

    patchAsync();

    this.middleware();
    this.routes();
  }

  set portProp(prt: number | string)
  {
        typeof prt === 'number' ? this.port = prt : this.port = Number(prt);
  }

  get portProp(): number
  {
    return this.port;
  }

  private middleware(): void
  {
    this.server.use(express.json());
    this.server.use(cors());
  }

  private routes(): void
  {
    this.server.use(new RouterApp().getRouter());

    this.server.use((err: Error, req: Request, res: Response, next: NextFunction) => {
      res.status(400).json({
        error: err.message || "Erro inesperado"
      });
    });
  }

  private listen(): void
  {
    this.server.listen(this.port, ()=> {
        console.log(`
                Server Online!
                Go to: http://localhost:${this.port}
            `);
    })
  }

  public run(): void
  {
    this.listen();
  }
}


