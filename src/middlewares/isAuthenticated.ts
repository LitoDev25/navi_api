import "dotenv/config";
import type { Request, Response, NextFunction } from "express";
import pkg from "jsonwebtoken";
const { verify } = pkg;
import prismaClient from "../prisma/index.js";
import type { Payload } from "../dtos/user/authDTO.js";
import type { AdminRole } from "../generated/prisma/index.js";

export async function isAuthenticated(req: Request, res: Response, next: NextFunction) 
{
    try {
        const authToken = req.headers.authorization;

        if (!authToken) {
            return res.status(401).json({ error: "Token missing" });
        }

        const parts = authToken.split(" ");

        if (parts.length !== 2) {
            return res.status(401).json({ error: "Token invalid format" });
        }

        const [scheme, token] = parts;

        if (!/^Bearer$/i.test(String(scheme))) {
            return res.status(401).json({ error: "Token malformatted" });
        }

        // Validate JWT
        const { sub } = verify(
            String(token),
            String(process.env.JWT_SECRET)
        ) as Payload;

        // Check user exists
        const user = await prismaClient.admin.findUnique({
            where: { id: sub },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        });

        if (!user) {
            return res.status(401).json({ error: "User not found" });
        }

        // Attach user data to the request
        req.user_id = user.id;
        req.user_role = user?.role as AdminRole;

        return next();
    } 
    catch (err) {
        return res.status(401).json({ error: "Token invalid or expired" });
    }
}
