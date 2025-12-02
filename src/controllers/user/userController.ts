import { type Request, type Response } from "express";
import type { UserDTO } from "../../dtos/user/userDTO.js";
import UserServices from "../../services/user/userServices.js";
import type { AuthDTO } from "../../dtos/user/authDTO.js";
import type { AdminRole } from "../../generated/prisma/index.js";

export default class UserController
{
    private userServices;

    constructor()
    {
        this.userServices = new UserServices();

        // binds
        this.create              = this.create.bind(this);
        this.auth                = this.auth.bind(this);
        this.show                = this.show.bind(this);
        this.update              = this.update.bind(this);
        this.updatePasswordPatch = this.updatePasswordPatch.bind(this);
        this.delete              = this.delete.bind(this);
        this.updateRole = this.updateRole.bind(this);
    }

    // POST /users
    public async create(req: Request<{}, {}, UserDTO>, res: Response): Promise<Response>
    {
        const data = req.body;
        const user = await this.userServices.createExecute(data);
        return res.json(user);
    }

    // POST /users/auth
    public async auth(req: Request<{}, {}, AuthDTO>, res: Response): Promise<Response> 
    {
        const data = req.body;
        
        if (!data.email || !data.password) {
            return res.status(401).json({ message: "Preencha todos os dados!" });
        }

        const user = await this.userServices.authExecute(data);
        return res.json(user);
    }

    // GET /users/me
    public async show(req: Request, res: Response)
    {
        const id = req.user_id;
        const role = req.user_role;

        const user = await this.userServices.showExecute(id, role);
        return res.json(user);
    }

    // update all infos on user
    public async update(req: Request<{ id: string }>, res: Response)
    {
        const loggedId = req.user_id;
        const loggedRole = req.user_role;
        const targetId = req.params.id;

        const { name, email } = req.body;

        const user = await this.userServices.updateExecute(
            loggedId,
            loggedRole as AdminRole,
            targetId,
            { name, email } // role removido!
        );

        return res.json(user);
    }

    public async updateRole(req: Request<{ id: string }>, res: Response) {
        const loggedRole = req.user_role;
        const targetId = req.params.id;
        const { role } = req.body;

        const updated = await this.userServices.updateRoleExecute(
            req.user_id,
            loggedRole as AdminRole,
            targetId,
            role
        );

        return res.json(updated);
    }


    // update password only
    public async updatePasswordPatch(req: Request<{ id: string }>, res: Response)
    {
        const loggedId = req.user_id;
        const loggedRole = req.user_role;
        const targetId = req.params.id;

        const { oldPassword, newPassword } = req.body;

        const user = await this.userServices.patchUpdatePassword(
            loggedId,
            loggedRole,
            targetId,
            oldPassword,
            newPassword
        );

        return res.json(user);
    }

    // Delete user
    public async delete(req: Request<{ id: string }>, res: Response)
    {
        const loggedRole = req.user_role;
        const targetId = req.params.id;

        const deleted = await this.userServices.deleteExecute(loggedRole, targetId);
        return res.json(deleted);
    }
}
