import "dotenv/config";
import { compare, hash } from "bcryptjs";
import { AdminRole } from "../../generated/prisma/index.js";
import prismaClient from "../../prisma/index.js";

import pkg from "jsonwebtoken";
const { sign } = pkg;

import type { UserDTO } from "../../dtos/user/userDTO.js";
import type { AuthDTO } from "../../dtos/user/authDTO.js";

export default class UserServices
{
    async createExecute( data: UserDTO )
    {
        const { name, email, password, role } =  data;

        if(!email) throw new Error("Email incorrect");

        const userExists = await prismaClient.admin.findFirst({
            where: {
                email: email
            }
        });

        if(userExists) throw new Error("User already exists!");

        const selectedRole = role && role in AdminRole
        ? AdminRole[role as keyof typeof AdminRole]
        : AdminRole.MANAGER;

        const passHash = await hash(password, 8);

        const user = await prismaClient.admin.create({
            data: {
                name,
                email,
                password: passHash,
                role: selectedRole
            },
            select: {
                id: true,
                name: true
            }
        })

        return user;
    }

    async authExecute( data: AuthDTO )
    {
        const { email, password } = data;

        // catch user for validations
        const user = await prismaClient.admin.findFirst({
            where: {
                email: email
            }
        });

        // Chack if user exists
        if( !user ) throw new Error("User or Password incorrect");
        // user bcrypt compare to check if password is equal on database.
        const passMatch = await compare(password, user.password);
        // validate password is true, if not return an error.
        if(!passMatch) throw new Error("user/password incorrect!");

        // if pass for validations, go to next step
        // Generate a JWT from authentication
        const token = sign(
            {
                name: user.name,
                email: user.email
            },
            String(process.env.JWT_SECRET),
            {
                subject: user.id,
                expiresIn: '7d'
            }
        )

        return {
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            },
            token
        };
    }

    async showExecute(id: string, role: string)
    {
        const user = await prismaClient.admin.findFirst({
            where: {
                id: id
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
            }
        })
        
        if(user?.role !== role )
        {
            throw new Error("You don´t have privilegies to see this infos");
        } 
        else
        {
            return user;
        }
    }

    async updateExecute(
        loggedId: string,
        loggedRole: AdminRole,
        targetId: string,
        data: { name?: string; email?: string }
    ) {
        // Somente ROOT pode atualizar outro usuário
        if (loggedRole !== AdminRole.ROOT && loggedId !== targetId) {
            throw new Error("You don't have permission to update this user.");
        }

        const updateData: any = {};
        if (data.name) updateData.name = data.name;
        if (data.email) updateData.email = data.email;

        const updated = await prismaClient.admin.update({
            where: { id: targetId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        });

        return updated;
    }


    async patchUpdatePassword(
        loggedId: string,
        loggedRole: string,
        targetId: string,
        oldPassword: string,
        newPassword: string
    ) {
        if (!oldPassword || !newPassword) {
            throw new Error("Informe a senha antiga e a nova senha.");
        }

        if (loggedRole !== "ROOT" && loggedId !== targetId) {
            throw new Error("Você não pode alterar a senha deste usuário.");
        }

        const user = await prismaClient.admin.findFirst({ where: { id: targetId } });
        if (!user) throw new Error("Usuário não encontrado.");

        if (loggedRole !== "ROOT") {
            const match = await compare(oldPassword, user.password);
            if (!match) throw new Error("Senha antiga incorreta.");
        }

        const newHash = await hash(newPassword, 8);

        return prismaClient.admin.update({
            where: { id: targetId },
            data: { password: newHash },
            select: { id: true, name: true, email: true, role: true }
        });
    }

    async updateRoleExecute(
        loggedId: string,
        loggedRole: AdminRole,
        targetId: string,
        newRole: string
    ) {
        // Apenas ROOT pode alterar role de usuários
        if (loggedRole !== AdminRole.ROOT) {
            throw new Error("Only ROOT can update roles.");
        }

        // Verificar se o alvo existe
        const targetUser = await prismaClient.admin.findUnique({
            where: { id: targetId },
            select: { id: true, role: true }
        });

        if (!targetUser) {
            throw new Error("User not found.");
        }

        // ROOT não pode modificar outro ROOT
        if (targetUser.role === AdminRole.ROOT && targetId !== loggedId) {
            throw new Error("You cannot modify another ROOT role.");
        }

        // Validar se newRole existe no enum
        if (!(newRole in AdminRole)) {
            throw new Error("Invalid role.");
        }

        const selectedRole = AdminRole[newRole as keyof typeof AdminRole];

        // Atualizar role
        const updated = await prismaClient.admin.update({
            where: { id: targetId },
            data: { role: selectedRole },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        });

        return updated;
    }

    async deleteExecute(loggedRole: string, targetId: string) {

        if (loggedRole !== "ROOT") {
            throw new Error("Apenas ROOT pode excluir usuários.");
        }

        const exists = await prismaClient.admin.findFirst({
            where: { id: targetId }
        });

        if (!exists) throw new Error("Usuário não encontrado.");

        await prismaClient.admin.delete({ where: { id: targetId } });

        return { message: "Usuário deletado com sucesso." };
    }


}
