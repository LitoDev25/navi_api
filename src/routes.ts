import { Router, type Request, type Response } from "express";

import UserController from "./controllers/user/userController.js";
import { isAuthenticated } from "./middlewares/isAuthenticated.js";

export default class RouterApp
{
    rtr: Router;
    constructor()
    {
        this.rtr = Router();
        
        this.setRouter();
    }

    home()
    {
        this.rtr.get('/', (req: Request, res: Response)=>{
            return res.json({
                status: "success",
                message: "all its ok"
            }) 
        })
    }

    user()
    {
        // Creation user router(with parameters default to admin or company or user)
        this.rtr.post('/user', new UserController().create);

        // authentication
        this.rtr.post('/user/auth', new UserController().auth);

        // Show informations
        this.rtr.get('/me', isAuthenticated, new UserController().show);

        // update basic infos(name, email)
        this.rtr.put('/users/:id', isAuthenticated, new UserController().update);

        // update password
        this.rtr.patch('/users/:id/password', isAuthenticated, new UserController().updatePasswordPatch);

        // update role
        this.rtr.patch('/users/:id/role', isAuthenticated, new UserController().updateRole);

        // delete
        this.rtr.delete('/users/:id', isAuthenticated, new UserController().delete);
    }

    teste()
    {
        this.rtr.get('/teste', (req: Request, res: Response)=>{
            throw new Error('Error!!!')
        })
    }


    private setRouter()
    {
        this.home();
        this.user();
        this.teste();
    }

    public getRouter()
    {
        return this.rtr;
    }
}